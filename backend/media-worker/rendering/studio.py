"""Render a validated Studio snapshot using only worker-owned local paths."""
import json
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


def render(doc, resolution):
    design = doc["design"]
    width, height = {"9:16": (resolution, resolution * 16 // 9),
                     "16:9": (resolution * 16 // 9, resolution),
                     "1:1": (resolution, resolution)}[design["ratio"]]
    width -= width % 2
    height -= height % 2
    assets = {a["id"]: a for a in doc["assets"]}
    total = 0
    segments = []
    for index, clip in enumerate(doc["clips"]):
        length = clip["end"] - clip["start"]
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
        scale = f"scale={width}:{height}:force_original_aspect_ratio="
        if design["fit"] == "cover":
            scale += f"increase,crop={width}:{height}"
        else:
            scale += f"decrease,pad={width}:{height}:(ow-iw)/2:(oh-ih)/2:color=0x{design['background'][1:]}"
        scale += ",setsar=1,fps=30,format=yuv420p"
        if doc["mode"] == "Ranking Videos":
            scale += f",drawtext=text='#{index+1} / {len(doc['clips'])}':fontsize=36:fontcolor=white:x=20:y=20:box=1:boxcolor=black@0.6"
        output = f"segment-{index}.mp4"
        run(args + ["-map", "0:v:0", "-map", "0:a:0" if audio else "1:a:0",
                    "-vf", scale, "-af", f"volume={design['volume']/100 if audio else 0},apad",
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
                       f"amix=inputs={len(labels)}:duration=first:normalize=0,alimiter=limit=0.95[a]")
    if filters:
        args += ["-filter_complex", ";".join(filters)]
    args += ["-map", "[v]" if video_filters else "0:v", "-map", "[a]" if len(labels) > 1 else "0:a",
             "-t", str(total), "-c:v", "libx264", "-preset", "veryfast", "-threads", "2",
             "-pix_fmt", "yuv420p", "-c:a", "aac", "-movflags", "+faststart", "output.mp4"]
    run(args)


if __name__ == "__main__":
    with open("document.json", encoding="utf-8") as file:
        document = json.load(file)
    render(document, int(sys.argv[1]))
