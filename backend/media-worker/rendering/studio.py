"""Render a validated Studio snapshot using only worker-owned local paths."""
import json
import re
import os
from pathlib import Path
from shutil import copyfile
import subprocess
import sys
import wave
from quality_control import measure, duplicate_pairs, check_narration

FFMPEG = os.environ.get("FFMPEG_PATH", "ffmpeg")
FFPROBE = os.environ.get("FFPROBE_PATH", "ffprobe")
FORMATS = "mov,matroska,webm,mp3,wav,ogg,flac,aac,avi,mpegts,png_pipe,jpeg_pipe,webp_pipe,gif,bmp_pipe,image2"


def prepare_rank_label_font(family):
    if not family:
        return None
    if os.name == "nt":
        folder = Path(os.environ.get("WINDIR", "C:/Windows")) / "Fonts"
        fonts = {"sans-serif": "arialbd.ttf", "serif": "timesbd.ttf", "monospace": "consolab.ttf"}
    else:
        folder = Path("/usr/share/fonts/truetype/dejavu")
        fonts = {"sans-serif": "DejaVuSans-Bold.ttf", "serif": "DejaVuSerif-Bold.ttf",
                 "monospace": "DejaVuSansMono-Bold.ttf"}
    source = folder / fonts[family]
    if not source.is_file():
        return None
    # A relative path avoids drive letters and spaces in FFmpeg's filter syntax.
    filename = "rank-label-font.ttf"
    copyfile(source, filename)
    return filename


def run(args):
    subprocess.run([FFMPEG, "-nostdin", "-hide_banner", "-loglevel", "error",
                    "-y", "-filter_threads", "1", "-filter_complex_threads", "1", *args],
                   check=True, timeout=600, capture_output=True)


def probe(path):
    result = subprocess.run([FFPROBE, "-v", "error", "-protocol_whitelist", "file,pipe",
                             "-format_whitelist", FORMATS, "-show_streams", "-show_format",
                             "-of", "json", path], check=True, timeout=30, capture_output=True)
    return json.loads(result.stdout)


def inspect_sources(doc):
    sources = {}
    for item in doc["clips"] + doc["tracks"]:
        if "assetId" not in item or item.get("kind") in ("Captions", "Overlay"):
            continue
        path = "media-" + item["assetId"]
        if path not in sources:
            info = probe(path)
            streams = {s["codec_type"]: s for s in reversed(info["streams"])}
            sources[path] = streams
        expected = "audio" if item.get("kind") in ("Voiceover", "Audio") else "video"
        stream = sources[path].get(expected)
        if not stream or stream.get("disposition", {}).get("attached_pic"):
            raise ValueError("Missing required " + expected + " stream")
        if float(stream.get("duration", 1)) <= 0:
            raise ValueError("Invalid source duration")
    return sources


def verify_export(path, width, height, frames):
    info = probe(path)
    streams = {s["codec_type"]: s for s in info["streams"]}
    v = streams.get("video", {})
    a = streams.get("audio", {})
    mp4 = path.endswith(".mp4")
    if (v.get("width"), v.get("height"), v.get("pix_fmt"), v.get("codec_name")) != (
            width, height, "yuv420p", "h264" if mp4 else "vp9"):
        raise ValueError("Invalid export video stream")
    if (a.get("sample_rate"), a.get("channels"), a.get("codec_name")) != (
            "48000", 2, "aac" if mp4 else "opus"):
        raise ValueError("Invalid export audio stream")
    if abs(float(info["format"]["duration"]) - frames / 30) > 0.08:
        raise ValueError("Export duration mismatch")
    if mp4 and (int(v.get("nb_frames", 0)) != frames or abs(float(a["duration"]) - frames / 30) > 0.05):
        raise ValueError("Export frame count or audio duration mismatch")
    # Verify presentation timestamps in decode order, including WebM with no nb_frames.
    result = subprocess.run([FFPROBE, "-v", "error", "-select_streams", "v:0",
                             "-show_entries", "frame=best_effort_timestamp_time", "-of", "json", path],
                            timeout=300, capture_output=True, check=True)
    decoded = json.loads(result.stdout)["frames"]
    if len(decoded) != frames or result.stderr:
        raise ValueError("Export video failed decode verification")
    for i, frame in enumerate(decoded):
        if abs(float(frame["best_effort_timestamp_time"]) - i / 30) > 0.015:
            raise ValueError("Discontinuous export timestamps")


def transcript_filter(doc, width, height, resolution, min_y=0):
    words = sorted((t for t in doc["tracks"] if t.get("kind") == "Captions" and (t.get("sourceClipId") or t.get("sourceJob"))), key=lambda t: t["start"])
    s = doc["design"].get("captions", {})
    if not words or not s.get("enabled", True):
        return None
    font = {"sans-serif": "DejaVu Sans", "serif": "DejaVu Serif",
            "monospace": "DejaVu Sans Mono"}[s.get("font", "sans-serif")]
    def tint(value):
        return "&H" + value[5:7] + value[3:5] + value[1:3] + "&"
    def stamp(t):
        cs = round(t * 100)
        return f"{cs//360000}:{cs//6000%60:02}:{cs//100%60:02}.{cs%100:02}"
    scale = resolution / 1080
    y = s.get("y", 72)
    safe = s.get("safe", True)
    if safe:
        y = min(78, max(10, y))
    y = max(min_y, y)
    margin = round(width * (0.10 if safe else 0.02))
    opacity = s.get("opacity", 45)
    alpha = round(255 * (1 - opacity / 100))
    size = s.get("size", 48) * scale
    bold = -1 if s.get("bold", True) else 0
    outline = s.get("outline", 2) * scale
    shadow = s.get("shadow", 1) * scale
    normal = tint(s.get("color", "#ffffff"))
    highlight = tint(s.get("highlight", "#ffe06b"))
    header = f"""[Script Info]
ScriptType: v4.00+
PlayResX: {width}
PlayResY: {height}
ScaledBorderAndShadow: yes
[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Words,{font},{size},&H00FFFFFF,&H00FFFFFF,&H00000000,&H{alpha:02X}000000,{bold},0,0,0,100,100,0,0,{4 if opacity else 1},{outline},{shadow},5,{margin},{margin},0,1
[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    limit = {"word": 1, "phrase": 4, "sentence": 10}[s.get("grouping", "word")]
    groups = []
    for word in words:
        if (not groups or len(groups[-1]) >= limit or
                previous.get("sourceClipId") != word.get("sourceClipId") or
                previous.get("sourceJob") != word.get("sourceJob") or
                word["start"] - previous["end"] > 0.5 or previous["text"].strip().endswith((".", "!", "?"))):
            groups.append([])
        groups[-1].append(word)
        previous = word
    with open("captions.ass", "w", encoding="utf-8") as out:
        out.write(header)
        for group in groups:
            times = sorted({w[key] for w in group for key in ("start", "end")})
            for start, end in zip(times, times[1:]):
                if round(end * 100) <= round(start * 100):
                    continue
                parts = []
                for w in group:
                    active = s.get("active", True) and w["start"] <= start < w["end"]
                    text = " ".join(w["text"].split()).replace("\\", "＼").replace("{", "｛").replace("}", "｝")
                    parts.append("{\\c" + (highlight if active else normal) + "}" + text)
                position = "{\\pos(" + str(width // 2) + "," + str(round(height * y / 100)) + ")}"
                out.write(f"Dialogue: 0,{stamp(start)},{stamp(end)},Words,,0,0,0,," + position + " ".join(parts) + "\n")
    return "ass=captions.ass"


def original_dimensions(stream, resolution):
    # FFmpeg autorotates decoded input. Respect display pixels (including SAR)
    # while bounding the output to the same maximum frame size as normal exports.
    width, height = stream["width"], stream["height"]
    sar = stream.get("sample_aspect_ratio", "1:1")
    try:
        numerator, denominator = (int(value) for value in sar.split(":"))
        if numerator > 0 and denominator > 0:
            width *= numerator / denominator
    except (ValueError, AttributeError):
        pass
    rotation = next((item["rotation"] for item in stream.get("side_data_list", [])
                     if "rotation" in item), stream.get("tags", {}).get("rotate", 0))
    if round(float(rotation)) % 180 == 90:
        width, height = height, width
    factor = min(1, resolution / min(width, height), (resolution * 16 / 9) / max(width, height))
    return max(2, round(width * factor / 2) * 2), max(2, round(height * factor / 2) * 2)


def countdown_document(doc, ranked, ranks):
    clips = doc["clips"]
    ordered = ([clip for clip in clips if clip.get("role") == "intro"]
               + sorted(ranked, key=lambda clip: ranks[clip["id"]], reverse=True)
               + [clip for clip in clips if clip.get("role") == "outro"])
    if ordered == clips:
        return doc

    def offsets(items):
        positions = {}
        position = 0
        for clip in items:
            positions[clip["id"]] = position
            position += (clip["end"] - clip["start"]) / clip.get("speed", 1)
        return positions

    before, after = offsets(clips), offsets(ordered)
    tracks = []
    for track in doc["tracks"]:
        clip_id = track.get("sourceClipId")
        if clip_id in before:
            shift = after[clip_id] - before[clip_id]
            track = {**track, "start": max(0, track["start"] + shift), "end": track["end"] + shift}
        tracks.append(track)
    return {**doc, "clips": ordered, "tracks": tracks}


def render(doc, resolution, output_format="mp4", original=False):
    design = doc["design"]
    sources = inspect_sources(doc)
    automatic = design.get("autoMix", False)
    voices = []
    narration = []
    long_edge = round(resolution * 16 / 9 / 2) * 2
    width, height = {"9:16": (resolution, long_edge),
                     "16:9": (long_edge, resolution),
                     "1:1": (resolution, resolution)}[design["ratio"]]
    if original:
        if len(doc["clips"]) != 1 or doc["tracks"]:
            raise ValueError("Original extraction requires one video and no added tracks.")
        width, height = original_dimensions(sources["media-" + doc["clips"][0]["assetId"]]["video"], resolution)
    width -= width % 2
    height -= height % 2
    typography = design.get("typography")
    def title_filter(name, top, duration):
        if not typography or not design["title"]:
            return ""
        s = typography
        def color(value, opacity=100):
            return "&H%02X%s%s%s" % (round(255*(1-opacity/100)), value[5:7], value[3:5], value[1:3])
        def stamp(seconds):
            cs = round(seconds*100)
            return f"{cs//360000}:{cs//6000%60:02}:{cs//100%60:02}.{cs%100:02}"
        # Strip ASS control characters from user text, never interpolate it into a filter.
        words = re.split(r"(\s+)", design["title"])
        parts = []
        i = 0
        for word in words:
            if not word.strip():
                parts.append(" ")
                continue
            safe = word.replace("\\", "＼").replace("{", "｛").replace("}", "｝")
            tint = s["highlightColor"] if i in s["highlights"] else design["textColor"]
            parts.append("{\\c" + "&H" + color(tint)[4:] + "&}" + safe)
            i += 1
        font = {"sans-serif":"DejaVu Sans","serif":"DejaVu Serif","monospace":"DejaVu Sans Mono"}[s["font"]]
        factor = resolution / 1080
        align = {"left":7,"center":8,"right":9}[s["align"]]
        x = width * (s["x"]/100 + {"left":-0.45,"center":0,"right":0.45}[s["align"]])
        y = height * (top if s["y"] is None else s["y"]/100)
        style = f"Style: Title,{font},{design['fontSize']*factor},{color(design['textColor'],s['opacity'])},&H00000000,{color(s['strokeColor'],s['opacity'])},{color(s['background'],s['backgroundOpacity'])},-1,0,0,0,100,100,{s['spacing']*factor},0,{3 if s['backgroundOpacity'] else 1},{s['stroke']*factor},{s['shadow']*factor},{align},10,10,10,1"
        header = f"[Script Info]\nScriptType: v4.00+\nPlayResX: {width}\nPlayResY: {height}\nWrapStyle: 0\n[V4+ Styles]\nFormat: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding\n{style}\n[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n"
        position = "{\\pos(" + str(round(x)) + "," + str(round(y)) + ")}"
        Path(name).write_text(header + f"Dialogue: 0,0:00:00.00,{stamp(duration)},Title,,0,0,0,," + position + "".join(parts) + "\n", encoding="utf-8")
        return "ass=" + name

    assets = {a["id"]: a for a in doc["assets"]}
    requested_total = 0
    rendered_frames = 0
    segments = []
    ranking = doc["mode"] == "Ranking Videos"
    legacy_ranking = design.get("ranking", {})
    config = {"activeColor": "#ffcf55", "hiddenColor": "#888888", "listColor": "#ffffff",
              "highlight": "", "font": "sans-serif", "fontSize": 42, "videoTop": 43,
              "videoHeight": 54, "videoLeft": 0, "videoRight": 0, "videoFit": "",
              "listPosition": "above-video", "listTop": 13, "listBottom": None,
              "listLeft": 5, "listRight": 5, "listSpacing": 0, "reveal": True,
              "outlineWidth": 4, "outlineColor": "#000000", "outlineOpacity": 85, "listAlign": "left",
              "titleX": 50, "titleY": None, "layout": "legacy", "animate": False, "captionSafe": True,
              **legacy_ranking}
    if "listPosition" not in legacy_ranking:
        config["listPosition"] = "custom" if legacy_ranking.get("listBottom") is not None else "above-video"
    label_family = config.get("labelFont", config["font"])
    label_fontfile = prepare_rank_label_font(config.get("labelFont")) if ranking else None
    ranked = [c for c in doc["clips"] if c.get("role", "rank") == "rank"]
    used_ranks = {c.get("rank") for c in ranked if c.get("rank") is not None}
    free_ranks = iter(n for n in range(1, len(doc["clips"]) + 1) if n not in used_ranks)
    ranks = {c["id"]: c["rank"] if "rank" in c else next(free_ranks) for c in ranked}
    if ranking:
        doc = countdown_document(doc, ranked, ranks)
    ranked.sort(key=lambda c: ranks[c["id"]], reverse=config["layout"] == "countdown")
    caption_safe = ranking and config["captionSafe"]
    reserve_rank_band = caption_safe and config["videoTop"] < 36
    video_top = 36 if reserve_rank_band else config["videoTop"]
    video_height = (max(10, config["videoTop"] + config["videoHeight"] - video_top)
                    if reserve_rank_band else config["videoHeight"])
    revealed = set()
    for index, clip in enumerate(doc["clips"]):
        source_length = clip["end"] - clip["start"]
        speed = clip.get("speed", 1)
        requested_total += source_length / speed
        target = max(rendered_frames + 1, round(requested_total * 30))
        frames = target - rendered_frames
        rendered_frames = target
        length = frames / 30
        source = "media-" + clip["assetId"]
        image = assets[clip["assetId"]]["kind"] == "image"
        args = ["-protocol_whitelist", "file,pipe", "-format_whitelist", FORMATS]
        if image:
            args += ["-loop", "1", "-framerate", "30"]
        else:
            args += ["-ss", str(clip["start"])]
        args += ["-i", source]
        audio = not image and "audio" in sources[source] and not design["muted"]
        if not audio:
            args += ["-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo"]
        is_rank = ranking and clip.get("role", "rank") == "rank"
        if is_rank:
            video_left_px = round(width * config["videoLeft"] / 100 / 2) * 2
            video_right_px = round(width * config["videoRight"] / 100 / 2) * 2
            band_width = max(2, round((width - video_left_px - video_right_px) / 2) * 2)
            band_height = max(2, round(height * video_height / 100 / 2) * 2)
            top = min(height - band_height, round(height * video_top / 100 / 2) * 2)
        else:
            video_left_px, band_width, band_height, top = 0, width, height, 0
        fit = (config["videoFit"] or clip.get("fit", design["fit"])) if is_rank else clip.get("fit", design["fit"])
        if is_rank and reserve_rank_band:
            fit = "contain"
        x = clip.get("cropX", 50) / 100
        y = clip.get("cropY", 50) / 100
        scale = f"trim=duration={source_length},setpts=(PTS-STARTPTS)/{speed}"
        # Fit using display aspect ratio rather than encoded pixel aspect ratio,
        # then normalize SAR before padding/cropping. Even dimensions avoid
        # odd YUV chroma rounding and match the browser's object-fit.
        if original:
            scale += f",scale={band_width}:{band_height},setsar=1"
        elif fit == "cover":
            scale += (f",scale=w='max(2,ceil(max({band_width},{band_height}*dar)/2)*2)':"
                      f"h='max(2,ceil(max({band_height},{band_width}/dar)/2)*2)',setsar=1")
            end_x = clip.get("cropEndX", x * 100) / 100
            end_y = clip.get("cropEndY", y * 100) / 100
            crop_x = f"(iw-ow)*({x}+({end_x}-{x})*min(1,t/{length}))"
            crop_y = f"(ih-oh)*({y}+({end_y}-{y})*min(1,t/{length}))"
            scale += f",crop={band_width}:{band_height}:'{crop_x}':'{crop_y}'"
        else:
            scale += (f",scale=w='max(2,trunc(min({band_width},{band_height}*dar)/2)*2)':"
                      f"h='max(2,trunc(min({band_height},{band_width}/dar)/2)*2)',setsar=1,"
                      f"pad={band_width}:{band_height}:(ow-iw)/2:(oh-ih)/2:color=0x{design['background'][1:]}")
        zoom = clip.get("zoom", 1)
        if zoom > 1 and "zoomEnd" not in clip:
            zoom_width = round(band_width * zoom / 2) * 2
            zoom_height = round(band_height * zoom / 2) * 2
            scale += f",scale={zoom_width}:{zoom_height},crop={band_width}:{band_height}:(iw-ow)*{x}:(ih-oh)*{y}"
        # Allow only two frames of rounding at the tail, not a long frozen picture.
        scale += (f",setsar=1,fps=30:start_time=0:round=near,format=yuv420p,"
                  f"tpad=stop_mode=clone:stop_duration=0.067,trim=end_frame={frames},setpts=N/(30*TB)")
        if "zoomEnd" in clip:
            end_zoom = clip["zoomEnd"]
            zoom_expr = f"{zoom}+({end_zoom}-{zoom})*min(1,on/{max(1, frames-1)})"
            scale += (f",zoompan=z='{zoom_expr}':x='(iw-iw/zoom)*{x}':y='(ih-ih/zoom)*{y}':"
                      f"d=1:s={band_width}x{band_height}:fps=30,setsar=1")
        brightness = clip.get("brightness", 0) / 200
        contrast = 1 + clip.get("contrast", 0) / 200
        saturation = 1 + clip.get("saturation", 0) / 100
        if brightness or contrast != 1 or saturation != 1:
            scale += f",eq=brightness={brightness}:contrast={contrast}:saturation={saturation}"
        # Transform the already fitted video band, before ranking graphics and captions.
        background = design["background"][1:]
        if clip.get("flipX"):
            scale += ",hflip"
        if clip.get("flipY"):
            scale += ",vflip"
        rotation = clip.get("rotation", 0)
        if rotation:
            scale += f",rotate={rotation}*PI/180:ow=iw:oh=ih:fillcolor=0x{background}"
        position_x = round(band_width * clip.get("positionX", 0) / 100 / 2) * 2
        position_y = round(band_height * clip.get("positionY", 0) / 100 / 2) * 2
        if position_x or position_y:
            scale += (f",pad={band_width*3}:{band_height*3}:{band_width}:{band_height}:color=0x{background},"
                      f"crop={band_width}:{band_height}:{band_width-position_x}:{band_height-position_y}")
        opacity = clip.get("opacity", 100) / 100
        if opacity < 1:
            red, green, blue = (int(background[i:i+2], 16) for i in (0, 2, 4))
            scale += (f",format=rgb24,lutrgb=r='val*{opacity}+{red}*(1-{opacity})':"
                      f"g='val*{opacity}+{green}*(1-{opacity})':b='val*{opacity}+{blue}*(1-{opacity})',format=yuv420p")
        if clip.get("fade"):
            fade = min(0.25, length / 3)
            scale += f",fade=t=in:d={fade},fade=t=out:st={length-fade}:d={fade}"
        if is_rank:
            scale += f",pad={width}:{height}:{video_left_px}:{top}:color=0x{design['background'][1:]}"
            revealed.add(clip["id"])
        text_count = 0

        def label(text, y_pos, font_color, font_size, x_pos="w*0.05", font="sans-serif",
                  border=None, animate=False, box=None, fontfile=None):
            nonlocal text_count
            if not text:
                return ""
            name = f"segment-text-{index}-{text_count}.txt"
            text_count += 1
            Path(name).write_text(text.replace("\n", " "), encoding="utf-8")
            effects = ":shadowcolor=black@0.65:shadowx=1:shadowy=1"
            if border is not None:
                thickness, color, opacity = border
                effects = f":borderw={max(0, round(thickness))}:bordercolor=0x{color[1:]}@{opacity / 100}"
            if animate:
                effects += ":alpha='min(1,0.35+t/0.15)'"
            if box:
                effects += f":box=1:boxcolor=0x{box[1:]}:boxborderw={max(1, round(resolution / 1080 * 12))}"
            font_option = f"fontfile={fontfile}" if fontfile else f"font={font}"
            return (f",drawtext=textfile={name}:expansion=none:{font_option}:fontcolor=0x{font_color[1:]}:"
                    f"fontsize={max(1 if border is not None else 8, round(font_size))}:x={x_pos}:y={y_pos}{effects}")

        title_x = f"w*{config['titleX'] / 100}-tw/2"
        title_y = config["titleY"]
        if is_rank:
            scale += (',' + title_filter(f'title-{index}.ass', 0.025, length) if typography and design['title'] else label(design['title'], f'h*{0.025 if title_y is None else title_y / 100}', design['textColor'], design['fontSize'] * resolution / 1080, title_x, config['font']))
            scale += label(config["highlight"], "h*0.075", config["activeColor"], design["fontSize"] * resolution / 1080, "(w-tw)/2", config["font"])
            video_top_percent = config["videoTop"]
            video_bottom_percent = min(100, video_top_percent + config["videoHeight"])
            if caption_safe:
                list_top_percent, list_bottom_percent = 14, 34
            elif config["listPosition"] == "below-video":
                list_top_percent, list_bottom_percent = video_bottom_percent, 100
            elif config["listPosition"] == "over-video":
                list_top_percent, list_bottom_percent = video_top_percent, video_bottom_percent
            elif config["listPosition"] == "custom":
                list_top_percent = config["listTop"]
                list_bottom_percent = config["listBottom"]
                if list_bottom_percent is None:
                    list_bottom_percent = video_top_percent if video_top_percent > list_top_percent else 100
            else:
                # Keep the list in the space above the video, even when the
                # user moves the video higher than the default list top.
                list_top_percent = min(config["listTop"], max(0, video_top_percent - 1))
                list_bottom_percent = video_top_percent
            list_top = height * list_top_percent / 100
            list_bottom = height * list_bottom_percent / 100
            available = max(0, list_bottom - list_top)
            row_gap = height * config["listSpacing"] / 100
            display_rows = [clip] if config["layout"] == "active" else ranked
            if caption_safe and len(display_rows) > 1:
                row_gap = min(row_gap, available / (2 * (len(display_rows) - 1)))
            if config["layout"] == "active":
                gap = width * 0.006
                bar_width = (width * 0.76 - gap * (len(ranked) - 1)) / max(1, len(ranked))
                # Progress follows actual playback order, not sorted rank numbers.
                for i, item in enumerate(c for c in doc["clips"] if c["id"] in ranks):
                    tint = "0x" + config["activeColor"][1:] if item["id"] in revealed else "white@0.4"
                    scale += f",drawbox=x={round(width*0.06+i*(bar_width+gap))}:y={round(height*0.12)}:w={max(1,round(bar_width))}:h={max(1,round(width*0.0055))}:color={tint}:t=fill"
            row_height = min(config["fontSize"] * resolution / 1080 * 1.18,
                             max(0, (available - row_gap * max(0, len(display_rows) - 1)) / max(1, len(display_rows))))
            font_size = min(config["fontSize"] * resolution / 1080, row_height / 1.18)
            list_left = width * config["listLeft"] / 100
            list_width = width * (100 - config["listLeft"] - config["listRight"]) / 100
            border = config["outlineWidth"] * resolution / 1080
            x_pos = str(round(list_left))
            if config["listAlign"] == "center":
                x_pos = f"{list_left}+({list_width}-tw)/2"
            elif config["listAlign"] == "right":
                x_pos = f"{list_left + list_width}-tw"
            for row, item in enumerate(display_rows):
                active = item["id"] == clip["id"]
                visible = item["id"] in revealed or not config["reveal"]
                rank_text = f"#{ranks[item['id']]}"
                if visible and config["layout"] != "active":
                    rank_text += "  " + (item.get("label") or assets[item["assetId"]]["name"])
                color = config["activeColor"] if active else config["listColor"] if visible else config["hiddenColor"]
                item_font = min(font_size, max(0, list_width - border * 2) / max(1, len(rank_text) * 0.68))
                if item_font < 1:
                    continue
                badge = config["layout"] == "active"
                scale += label(rank_text, round(list_top + row * (row_height + row_gap)),
                               "#111111" if badge else color, item_font,
                               x_pos=x_pos, font=label_family, fontfile=label_fontfile,
                               border=(0 if badge else border, config["outlineColor"], config["outlineOpacity"]),
                               animate=active and config["animate"],
                               box=config["activeColor"] if badge else None)
        if ranking and clip.get("role") == "intro" and not clip.get("teaser"):
            scale += (',' + title_filter(f'title-{index}.ass', 0.30, length) if typography and design['title'] else label(design['title'], f'h*{0.30 if title_y is None else title_y / 100}', design['textColor'], design['fontSize'] * resolution / 1080, title_x, config['font']))
            scale += label(config["highlight"], "h*0.43", config["activeColor"], design["fontSize"] * resolution / 1080, "(w-tw)/2", config["font"])
        if is_rank and config["layout"] != "legacy":
            caption = clip.get("caption", "").replace("\n", " ")
            caption_font = min(design["fontSize"] * resolution / 1080, width * 0.76 / max(1, len(caption) * 0.68))
            scale += label(caption, "h*0.72", design["textColor"], caption_font,
                           "w*0.44-tw/2", border=(3*resolution/1080, "#000000", 100))
        else:
            scale += label(clip.get("caption", ""), "h*0.85", design["textColor"], design["fontSize"] * resolution / 1080, "(w-tw)/2")
        output = f"segment-{index}.mp4"
        volume = design["volume"] * clip.get("volume", 100) / 10000 if audio else 0
        if automatic:
            volume *= 0.65
        audio_filter = f"atrim=duration={source_length},asetpts=PTS-STARTPTS,atempo={speed},volume={volume}"
        if clip.get("bass"):
            audio_filter += f",bass=g={clip['bass'] / 10}"
        if clip.get("treble"):
            audio_filter += f",treble=g={clip['treble'] / 10}"
        if clip.get("fade"):
            fade = min(0.25, length / 3)
            audio_filter += f",afade=t=in:d={fade},afade=t=out:st={length-fade}:d={fade}"
        samples = frames * 1600
        audio_filter += f",aresample=48000:async=1:first_pts=0,apad,atrim=end_sample={samples},asetpts=N/SR/TB"
        audio_output = f"segment-{index}.wav"
        # Keep AAC encoder padding and audio stream durations out of video concatenation.
        run(args + ["-map", "0:v:0", "-an", "-vf", scale,
                    "-frames:v", str(frames), "-c:v", "libx264", "-preset", "veryfast",
                    "-threads", "2", "-r", "30", "-fps_mode", "cfr", "-g", "60",
                    "-video_track_timescale", "90000", output,
                    "-map", "0:a:0" if audio else "1:a:0", "-vn",
                    "-af", audio_filter, "-t", str(length), "-c:a", "pcm_s16le",
                    "-ar", "48000", "-ac", "2", audio_output])
        probe = subprocess.run([FFPROBE, "-v", "error", "-select_streams", "v:0",
                                "-show_entries", "stream=nb_frames", "-of", "json", output],
                               check=True, timeout=15, capture_output=True)
        streams = json.loads(probe.stdout)["streams"]
        if not streams or int(streams[0].get("nb_frames", "0")) != frames:
            raise ValueError(f"Clip {index + 1} has fewer video frames than its selected duration. Trim to the visible footage and retry.")
        segments.append((output, audio_output, frames))
    total = rendered_frames / 30
    Path("concat.txt").write_text("".join(
        f"file '{name}'\nduration {frames / 30:.9f}\n" for name, _, frames in segments))
    run(["-f", "concat", "-safe", "1", "-i", "concat.txt", "-c", "copy", "joined.mp4"])
    with wave.open("joined.wav", "wb") as joined:
        joined.setparams((2, 2, 48000, 0, "NONE", "not compressed"))
        for _, audio_output, frames in segments:
            remaining = frames * 1600
            with wave.open(audio_output, "rb") as source:
                while remaining:
                    count = min(remaining, 48000)
                    data = source.readframes(count)
                    joined.writeframesraw(data.ljust(count * 4, b"\0"))
                    remaining -= count
            Path(audio_output).unlink()
    args = ["-i", "joined.mp4", "-i", "joined.wav"]
    filters = []
    video_filters = ["setpts=N/(30*TB)"]
    labels = ["1:a"]
    text_index = 0

    def overlay(text, y, start=0, end=total, size=design["fontSize"]):
        nonlocal text_index
        if not text or end <= start:
            return
        name = f"text-{text_index}.txt"
        text_index += 1
        Path(name).write_text(text, encoding="utf-8")
        video_filters.append(f"drawtext=textfile={name}:expansion=none:fontcolor=0x{design['textColor'][1:]}:"
                             f"fontsize={round(size * resolution / 1080)}:x=(w-tw)/2:y={y}:"
                             f"box=1:boxcolor=black@0.45:boxborderw=8:enable='between(t,{start},{end})'")

    if not ranking:
        if typography and design["title"]:
            video_filters.append(title_filter("title-global.ass", 0.10, total))
        else:
            overlay(design["title"], "h*0.10")
    overlay(design["caption"], "h*0.80")
    overlay(design["watermark"], "h*0.92", size=30)
    for track in doc["tracks"]:
        if track.get("sourceClipId") or (track["kind"] == "Captions" and track.get("sourceJob")) or track["start"] >= total:
            continue
        end = min(track["end"], total)
        if track["kind"] in ("Captions", "Overlay"):
            overlay(track["text"], "h*0.72" if track["kind"] == "Captions" else "h*0.2",
                    track["start"], end)
        else:
            args += ["-protocol_whitelist", "file,pipe", "-format_whitelist", FORMATS, "-ss", str(track["offset"]),
                     "-t", str(end-track["start"]), "-i", "media-" + track["assetId"]]
            i = len(labels) + len(voices) + 1
            delay = round(track["start"] * 1000)
            filters.append(f"[{i}:a]aresample=48000,aformat=channel_layouts=stereo,"
                           f"volume={track['volume']/100},adelay={delay}:all=1[a{i}]")
            if track["kind"] == "Voiceover" and track["volume"] > 0:
                filters[-1] += f";[a{i}]asplit=2[mix{i}][voice{i}]"
                narration.append(f"[voice{i}]")
                label = f"mix{i}"
            else:
                label = f"a{i}"
            if automatic and track["kind"] == "Voiceover" and track["volume"] > 0:
                voices.append(label)
            else:
                labels.append(label)
    captions = transcript_filter(doc, width, height, resolution, min_y=46 if caption_safe else 0)
    if captions:
        video_filters.append(captions)
    if video_filters:
        filters.append("[0:v]" + ",".join(video_filters) + "[v]")
    if automatic and voices:
        filters.append("".join(f"[{v}]" for v in voices) +
                       f"amix=inputs={len(voices)}:normalize=0,apad,atrim=duration={total},asplit=2[key][speech]")
        filters.append("[1:a][key]sidechaincompress=threshold=0.025:ratio=8:attack=15:release=300[bed]")
        labels[0] = "bed"
        labels.append("speech")
    if automatic or len(labels) > 1:
        mix = "".join(f"[{label}]" for label in labels) + f"amix=inputs={len(labels)}:duration=first:normalize=0"
        if automatic:
            mix += ",loudnorm=I=-14:TP=-2:LRA=11,aresample=48000"
        mix += f",alimiter=limit=0.95:level=false:latency=true,apad,atrim=duration={total},asetpts=N/SR/TB"
        filters.append(mix + "[a]")
    if narration:
        filters.append("".join(narration) + f"amix=inputs={len(narration)}:normalize=0[narration]")
    if filters:
        args += ["-filter_complex", ";".join(filters)]
    args += ["-map", "[v]" if video_filters else "0:v", "-map", "[a]" if automatic or len(labels) > 1 else "1:a",
             "-ar", "48000", "-ac", "2", "-r", "30", "-fps_mode", "cfr", "-t", str(total), "-threads", "2", "-pix_fmt", "yuv420p"]
    if output_format == "webm":
        args += ["-c:v", "libvpx-vp9", "-deadline", "realtime", "-cpu-used", "4", "-crf", "32",
                 "-b:v", "0", "-c:a", "libopus", "output.webm"]
    elif output_format == "mp4":
        args += ["-c:v", "libx264", "-preset", "veryfast", "-crf", "23", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", "output.mp4"]
    else:
        raise ValueError("Unsupported output format")
    if narration:
        args += ["-map", "[narration]", "-t", str(total), "-ar", "16000", "-ac", "1",
                 "-c:a", "pcm_s16le", "narration.wav"]
    run(args)
    path = "output." + output_format
    verify_export(path, width, height, rendered_frames)
    report = measure(FFMPEG, path, doc)
    report["version"] = 2
    report["duplicates"] = duplicate_pairs(FFMPEG, doc["clips"], segments)
    report["blockers"] = []
    required = design.get("requireNarration", False)
    audible = bool(narration) and check_narration("narration.wav") and report["truePeak"] is not None
    report["narration"] = {"required": required, "audible": audible}
    if required and not audible:
        report["blockers"].append("Required voiceover is missing, muted or too quiet. Check the Voiceover track and render again.")
    elif narration and not audible:
        report["warnings"].append("Check the quiet or silent voiceover.")
    if report["truePeak"] is not None and report["truePeak"] >= 0:
        report["blockers"].append("Possible audio clipping. Reduce volume or enable automatic mixing and render again.")
    for first, second in report["duplicates"]:
        report["warnings"].append(f"Clips {first} and {second} look similar. Review before publishing.")
    used = {c["assetId"] for c in doc["clips"]}
    used.update(t["assetId"] for t in doc["tracks"] if t["kind"] in ("Audio", "Voiceover")
                and t["start"] < total and t["volume"] > 0)
    report["sources"] = [{"id": a["id"], "name": a["name"]} for a in doc["assets"] if a["id"] in used]
    Path("quality.json").write_text(json.dumps(report), encoding="utf-8")


if __name__ == "__main__":
    with open("document.json", encoding="utf-8") as file:
        document = json.load(file)
    render(document, int(sys.argv[1]), sys.argv[2] if len(sys.argv) > 2 else "mp4",
           len(sys.argv) > 3 and sys.argv[3] == "original")
