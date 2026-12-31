"""Measure decoded output without uploading media or logging user text."""
import json
import math
import subprocess
from statistics import median


def detect_borders(ffmpeg, path, background):
    """Sample decoded edges, including dark-grey canvas padding, not just black frames.

    Consistent near-background strips are a warning, never a publishing blocker.
    A fully dark/title-card frame is ignored since it has no visible inner image.
    """
    size = 64
    result = subprocess.run([
        ffmpeg, "-nostdin", "-loglevel", "error", "-threads", "2", "-i", path, "-an",
        "-filter_threads", "1", "-vf", f"fps=2,scale={size}:{size}:flags=area,format=rgb24",
        "-f", "rawvideo", "-"
    ], timeout=180, check=True, capture_output=True)
    color = tuple(int(background[i:i+2], 16) for i in (1, 3, 5))
    frame_bytes = size * size * 3
    if len(result.stdout) % frame_bytes:
        raise ValueError("Incomplete border sample")
    samples = []
    total = 0
    for offset in range(0, len(result.stdout), frame_bytes):
        pixels = result.stdout[offset:offset + frame_bytes]
        # Match the configured canvas or black with compression tolerance.
        mask = [max(pixels[i:i+3]) <= 20 or all(abs(pixels[i+j] - color[j]) <= 14 for j in range(3))
                for i in range(0, frame_bytes, 3)]
        if sum(mask) > size * size * 0.90:
            continue
        total += 1
        rows = [sum(mask[y*size:(y+1)*size]) >= size * 0.94 for y in range(size)]
        columns = [sum(mask[x::size]) >= size * 0.94 for x in range(size)]

        def edge(flags):
            count = 0
            for flag in flags:
                if not flag:
                    break
                count += 1
            return count if count >= 2 else 0

        margins = [edge(columns), edge(columns[::-1]), edge(rows), edge(rows[::-1])]
        if any(margins) and (margins[0] + margins[1] < size * .85 and margins[2] + margins[3] < size * .85):
            # Ignore isolated narrow natural-dark edges; require meaningful lost area.
            coverage = (1 - (margins[0] + margins[1])/size) * (1 - (margins[2] + margins[3])/size)
            if coverage <= .90:
                samples.append(margins)
    detected = len(samples) >= 2 or (total == 1 and len(samples) == 1)
    return {
        "detected": detected, "samples": total,
        "affectedPercent": round(100 * len(samples) / max(1, total)),
        "marginsPercent": {name: round(median([m[i] for m in samples]) * 100 / size, 1) if samples else 0
                           for i, name in enumerate(("left", "right", "top", "bottom"))}
    }


def measure(ffmpeg, path, doc):
    result = subprocess.run([
        ffmpeg, "-nostdin", "-hide_banner", "-nostats", "-xerror", "-threads", "2",
        "-i", path, "-filter_threads", "1", "-vf",
        "scale=320:-2,freezedetect=n=0.001:d=1,blackdetect=d=0.5:pix_th=0.05",
        "-af", "loudnorm=I=-14:TP=-1:LRA=11:print_format=json", "-f", "null", "-"
    ], timeout=360, check=True, capture_output=True, text=True)
    log = result.stderr
    data, _ = json.JSONDecoder().raw_decode(log[log.rindex("{"):])
    def reading(key):
        value = float(data[key])
        return value if math.isfinite(value) else None
    loudness = reading("input_i")
    peak = reading("input_tp")
    warnings = []
    if peak is not None and peak > -1:
        warnings.append("True peak exceeds −1 dBTP. Lower the mix before publishing.")
    if loudness is not None and abs(loudness + 14) > 3:
        warnings.append("Loudness is outside −14 ±3 LUFS.")
    if doc["design"].get("captions", {}).get("safe") is False:
        warnings.append("Check caption margins on mobile.")
    if peak is None and any(t["kind"] == "Voiceover" and t["volume"] > 0 for t in doc["tracks"]):
        warnings.append("Silent export with an enabled voiceover. Check narration.")
    images = {a["id"] for a in doc["assets"] if a["kind"] == "image"}
    stills = []
    offset = 0
    seen = set()
    for clip in doc["clips"]:
        end = offset + (clip["end"] - clip["start"]) / clip.get("speed", 1)
        if clip["assetId"] in images:
            stills.append((offset, end))
        key = (clip["assetId"], clip["start"], clip["end"])
        if key in seen and "Repeated source selection." not in warnings:
            warnings.append("Repeated source selection.")
        seen.add(key)
        offset = end
    for line in log.splitlines():
        if "freeze_start:" in line:
            start = float(line.split("freeze_start:")[1].split()[0])
            if not any(a - 0.05 <= start < b for a, b in stills):
                warnings.append(f"Check still footage at {start:.2f}s.")
        if "black_start:" in line:
            start = float(line.split("black_start:")[1].split()[0])
            if not any(a - 0.05 <= start < b for a, b in stills):
                warnings.append(f"Check black footage at {start:.2f}s.")
    framing = None
    try:
        framing = detect_borders(ffmpeg, path, doc["design"]["background"])
        if framing["detected"]:
            warnings.insert(0, f"Possible borders in {framing['affectedPercent']}% of sampled visible frames. "
                             "Review canvas fit and position; intentional borders are allowed.")
    except (subprocess.SubprocessError, ValueError, OSError):
        warnings.insert(0, "Border check unavailable. Review the exported framing manually.")
    return {"lufs": loudness, "truePeak": peak, "warnings": warnings[:20], "framing": framing}


def fingerprint(frame):
    # Horizontal brightness differences are less sensitive to compression than exact pixels.
    if max(frame) - min(frame) < 16:
        return None
    bits = 0
    for row in range(8):
        for col in range(8):
            i = row * 9 + col
            bits = (bits << 1) | (frame[i] > frame[i + 1])
    return bits


def duplicate_pairs(ffmpeg, clips, segments):
    if len(clips) < 2:
        return []
    # Sample five points per clip from the normalized timeline before global overlays.
    result = subprocess.run([ffmpeg, "-nostdin", "-loglevel", "error", "-threads", "2",
                             "-i", "joined.mp4", "-an", "-filter_threads", "1", "-vf",
                             "scale=9:8:flags=area,format=gray", "-fps_mode", "passthrough",
                             "-f", "rawvideo", "-"], timeout=300, check=True, capture_output=True)
    offset = 0
    samples = []
    matches = []
    for i, (_, _, count) in enumerate(segments):
        frames = []
        for point in (1, 3, 5, 7, 9):
            start = (offset + count * point // 10) * 72
            frame = result.stdout[start:start + 72]
            if len(frame) != 72:
                raise ValueError("Incomplete duplicate check")
            frames.append(fingerprint(frame))
        offset += count
        for j, previous in enumerate(samples):
            similar = sum(a is not None and b is not None and (a ^ b).bit_count() <= 6
                          for a, b in zip(frames, previous))
            if similar >= 4:
                matches.append([j + 1, i + 1])
                break
        samples.append(frames)
    return matches


def check_narration(path):
    import array
    import wave
    with wave.open(path, "rb") as voice:
        # Require signal in at least one 50 ms window. Ignore isolated clicks and noise floor.
        while True:
            data = voice.readframes(800)
            if not data:
                return False
            samples = array.array("h", data)
            if sum(x*x for x in samples) / len(samples) > 104**2:
                return True
