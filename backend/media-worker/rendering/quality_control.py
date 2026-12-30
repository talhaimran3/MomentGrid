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
