"""Measure decoded output without uploading media or logging user text."""
import json
import math
import subprocess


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
    return {"lufs": loudness, "truePeak": peak, "warnings": warnings[:20]}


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
