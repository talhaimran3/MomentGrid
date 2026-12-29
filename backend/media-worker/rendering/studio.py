"""Render a validated Studio snapshot using only worker-owned local paths."""
import json
import re
import os
from pathlib import Path
import subprocess
import sys

FFMPEG = os.environ.get("FFMPEG_PATH", "ffmpeg")
FFPROBE = os.environ.get("FFPROBE_PATH", "ffprobe")
FORMATS = "mov,matroska,webm,mp3,wav,ogg,flac,aac,avi,mpegts,png_pipe,jpeg_pipe,webp_pipe,gif,bmp_pipe,image2"


def run(args):
    subprocess.run([FFMPEG, "-nostdin", "-hide_banner", "-loglevel", "error",
                    "-y", "-filter_threads", "1", "-filter_complex_threads", "1", *args],
                   check=True, timeout=600, capture_output=True)


def has_audio(path):
    result = subprocess.run([FFPROBE, "-v", "error", "-protocol_whitelist", "file,pipe",
                             "-format_whitelist", FORMATS, "-select_streams", "a", "-show_entries", "stream=index",
                             "-of", "csv=p=0", path], check=True, timeout=15, capture_output=True)
    return bool(result.stdout.strip())


def render(doc, resolution, output_format="mp4"):
    design = doc["design"]
    width, height = {"9:16": (resolution, resolution * 16 // 9),
                     "16:9": (resolution * 16 // 9, resolution),
                     "1:1": (resolution, resolution)}[design["ratio"]]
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
    total = 0
    segments = []
    ranking = doc["mode"] == "Ranking Videos"
    config = {"activeColor": "#ffcf55", "hiddenColor": "#888888", "listColor": "#ffffff",
              "highlight": "", "font": "sans-serif", "fontSize": 42, "videoTop": 43,
              "videoHeight": 54, "listTop": 13, "reveal": True, **design.get("ranking", {})}
    ranked = [c for c in doc["clips"] if c.get("role", "rank") == "rank"]
    used_ranks = {c.get("rank") for c in ranked if c.get("rank") is not None}
    free_ranks = iter(n for n in range(1, len(doc["clips"]) + 1) if n not in used_ranks)
    ranks = {c["id"]: c["rank"] if "rank" in c else next(free_ranks) for c in ranked}
    ranked.sort(key=lambda c: ranks[c["id"]])
    revealed = set()
    for index, clip in enumerate(doc["clips"]):
        source_length = clip["end"] - clip["start"]
        speed = clip.get("speed", 1)
        length = source_length / speed
        total += length
        source = "media-" + clip["assetId"]
        image = assets[clip["assetId"]]["kind"] == "image"
        args = ["-protocol_whitelist", "file,pipe", "-format_whitelist", FORMATS]
        if image:
            args += ["-loop", "1", "-framerate", "30"]
        else:
            args += ["-ss", str(clip["start"])]
        args += ["-i", source]
        audio = not image and has_audio(source) and not design["muted"]
        if not audio:
            args += ["-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo"]
        is_rank = ranking and clip.get("role", "rank") == "rank"
        band_height = max(2, round(height * config["videoHeight"] / 100 / 2) * 2) if is_rank else height
        top = min(height - band_height, round(height * config["videoTop"] / 100 / 2) * 2) if is_rank else 0
        fit = clip.get("fit", design["fit"])
        x = clip.get("cropX", 50) / 100
        y = clip.get("cropY", 50) / 100
        scale = f"trim=duration={source_length},setpts=(PTS-STARTPTS)/{speed},scale={width}:{band_height}:force_original_aspect_ratio="
        if fit == "cover":
            scale += f"increase,crop={width}:{band_height}:(iw-ow)*{x}:(ih-oh)*{y}"
        else:
            scale += f"decrease,pad={width}:{band_height}:(ow-iw)/2:(oh-ih)/2:color=0x{design['background'][1:]}"
        zoom = clip.get("zoom", 1)
        if zoom > 1:
            zoom_width = round(width * zoom / 2) * 2
            zoom_height = round(band_height * zoom / 2) * 2
            scale += f",scale={zoom_width}:{zoom_height},crop={width}:{band_height}:(iw-ow)*{x}:(ih-oh)*{y}"
        scale += ",setsar=1,fps=30,format=yuv420p"
        if clip.get("fade"):
            fade = min(0.25, length / 3)
            scale += f",fade=t=in:d={fade},fade=t=out:st={length-fade}:d={fade}"
        if is_rank:
            scale += f",pad={width}:{height}:0:{top}:color=0x{design['background'][1:]}"
            revealed.add(clip["id"])
        text_count = 0

        def label(text, y_pos, font_color, font_size, x_pos="w*0.05", font="sans-serif"):
            nonlocal text_count
            if not text:
                return ""
            name = f"segment-text-{index}-{text_count}.txt"
            text_count += 1
            Path(name).write_text(text.replace("\n", " "), encoding="utf-8")
            return (f",drawtext=textfile={name}:expansion=none:font={font}:fontcolor=0x{font_color[1:]}:"
                    f"fontsize={max(8, round(font_size))}:x={x_pos}:y={y_pos}:shadowcolor=black@0.65:shadowx=1:shadowy=1")

        if is_rank:
            scale += (',' + title_filter(f'title-{index}.ass', 0.025, length) if typography and design['title'] else label(design['title'], 'h*0.025', design['textColor'], design['fontSize'] * resolution / 1080, '(w-tw)/2', config['font']))
            scale += label(config["highlight"], "h*0.075", config["activeColor"], design["fontSize"] * resolution / 1080, "(w-tw)/2", config["font"])
            list_top = height * config["listTop"] / 100
            available = max(20, top - list_top) if top > list_top else max(20, height - list_top)
            row_height = min(config["fontSize"] * resolution / 1080 * 1.18, available / max(1, len(ranked)))
            font_size = min(config["fontSize"] * resolution / 1080, row_height * 0.85)
            for row, item in enumerate(ranked):
                active = item["id"] == clip["id"]
                visible = item["id"] in revealed or not config["reveal"]
                rank_text = f"#{ranks[item['id']]}"
                if visible:
                    rank_text += "  " + (item.get("label") or assets[item["assetId"]]["name"])
                color = config["activeColor"] if active else config["listColor"] if visible else config["hiddenColor"]
                scale += label(rank_text, round(list_top + row * row_height), color, font_size, font=config["font"])
        if ranking and clip.get("role") == "intro":
            scale += (',' + title_filter(f'title-{index}.ass', 0.30, length) if typography and design['title'] else label(design['title'], 'h*0.30', design['textColor'], design['fontSize'] * resolution / 1080, '(w-tw)/2', config['font']))
            scale += label(config["highlight"], "h*0.43", config["activeColor"], design["fontSize"] * resolution / 1080, "(w-tw)/2", config["font"])
        scale += label(clip.get("caption", ""), "h*0.85", design["textColor"], design["fontSize"] * resolution / 1080, "(w-tw)/2")
        output = f"segment-{index}.mp4"
        volume = design["volume"] * clip.get("volume", 100) / 10000 if audio else 0
        audio_filter = f"atrim=duration={source_length},asetpts=PTS-STARTPTS,atempo={speed},volume={volume},apad"
        if clip.get("fade"):
            fade = min(0.25, length / 3)
            audio_filter += f",afade=t=in:d={fade},afade=t=out:st={length-fade}:d={fade}"
        run(args + ["-map", "0:v:0", "-map", "0:a:0" if audio else "1:a:0",
                    "-vf", scale, "-af", audio_filter,
                    "-t", str(length), "-c:v", "libx264", "-preset", "veryfast", "-threads", "2",
                    "-c:a", "aac", "-ar", "48000", "-ac", "2", output])
        segments.append(output)
    Path("concat.txt").write_text("".join(f"file '{name}'\n" for name in segments))
    run(["-f", "concat", "-safe", "1", "-i", "concat.txt", "-c", "copy", "joined.mp4"])
    args = ["-i", "joined.mp4"]
    filters = []
    video_filters = []
    labels = ["0:a"]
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
        if track["start"] >= total:
            continue
        end = min(track["end"], total)
        if track["kind"] in ("Captions", "Overlay"):
            overlay(track["text"], "h*0.72" if track["kind"] == "Captions" else "h*0.2",
                    track["start"], end)
        else:
            args += ["-protocol_whitelist", "file,pipe", "-format_whitelist", FORMATS, "-ss", str(track["offset"]),
                     "-t", str(end-track["start"]), "-i", "media-" + track["assetId"]]
            i = len(labels)
            delay = round(track["start"] * 1000)
            filters.append(f"[{i}:a]aresample=48000,aformat=channel_layouts=stereo,"
                           f"volume={track['volume']/100},adelay={delay}:all=1[a{i}]")
            labels.append(f"a{i}")
    if video_filters:
        filters.append("[0:v]" + ",".join(video_filters) + "[v]")
    if len(labels) > 1:
        filters.append("".join(f"[{label}]" for label in labels) +
                       f"amix=inputs={len(labels)}:duration=longest:normalize=0,alimiter=limit=0.95[a]")
    if filters:
        args += ["-filter_complex", ";".join(filters)]
    args += ["-map", "[v]" if video_filters else "0:v", "-map", "[a]" if len(labels) > 1 else "0:a",
             "-t", str(total), "-threads", "2", "-pix_fmt", "yuv420p"]
    if output_format == "webm":
        args += ["-c:v", "libvpx-vp9", "-deadline", "realtime", "-cpu-used", "4", "-crf", "32",
                 "-b:v", "0", "-c:a", "libopus", "output.webm"]
    elif output_format == "mp4":
        args += ["-c:v", "libx264", "-preset", "veryfast", "-c:a", "aac", "-movflags", "+faststart", "output.mp4"]
    else:
        raise ValueError("Unsupported output format")
    run(args)


if __name__ == "__main__":
    with open("document.json", encoding="utf-8") as file:
        document = json.load(file)
    render(document, int(sys.argv[1]), sys.argv[2] if len(sys.argv) > 2 else "mp4")
