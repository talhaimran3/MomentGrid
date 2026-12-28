"""Local, trusted-file media tools and fixed diagnostic fixtures; JSON on stdout."""
import argparse
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile


def ffmpeg(args):
    subprocess.run([os.environ.get("FFMPEG_PATH", "ffmpeg"), "-nostdin", "-hide_banner",
                    "-loglevel", "error", *args], check=True, timeout=30,
                   capture_output=True)


def diagnostic(kind):
    root = os.environ.get("MEDIA_WORK_DIR") or None
    if root:
        Path(root).mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix="momentgrid-analysis-", dir=root) as folder:
        directory = Path(folder)
        if kind == "scene":
            from scene_detection.processor import detect_scenes
            video = directory / "scenes.mp4"
            ffmpeg(["-f", "lavfi", "-i", "color=red:size=160x120:rate=24:duration=1",
                    "-f", "lavfi", "-i", "color=blue:size=160x120:rate=24:duration=1",
                    "-filter_complex", "[0:v][1:v]concat=n=2:v=1:a=0", "-c:v", "libx264",
                    "-threads", "1", str(video)])
            scenes = detect_scenes(video)
            if len(scenes) != 2 or abs(scenes[0]["end"] - 1) > 0.15:
                raise ValueError("Unexpected scene boundaries")
            return {"sceneCount": len(scenes), "scenes": scenes}
        if kind == "duplicate":
            import cv2
            import numpy as np
            from duplicate_detection.processor import compare_images
            original = np.zeros((128, 128), dtype=np.uint8)
            cv2.rectangle(original, (10, 20), (70, 110), 200, -1)
            cv2.circle(original, (100, 40), 20, 255, -1)
            altered = cv2.resize(original, (96, 96))
            unrelated = np.random.default_rng(42).integers(0, 256, (128, 128), dtype=np.uint8)
            files = [directory / name for name in ("original.png", "resized.png", "other.png")]
            for path, image in zip(files, (original, altered, unrelated)):
                if not cv2.imwrite(str(path), image):
                    raise ValueError("Cannot write diagnostic image")
            similar = compare_images(files[0], files[1])
            different = compare_images(files[0], files[2])
            if not similar["similar"] or different["similar"]:
                raise ValueError("Unexpected perceptual comparison")
            return {"similar": similar, "different": different}
        if kind == "transcription":
            from transcription.processor import transcribe
            audio = directory / "speech.wav"
            ffmpeg(["-f", "lavfi", "-i", "flite=text=Hello world. This is a test.:voice=kal",
                    "-ar", "16000", "-ac", "1", str(audio)])
            result = transcribe(audio, os.environ.get("WHISPER_MODEL", "base"))
            text = " ".join(segment["text"] for segment in result["segments"]).lower()
            if not all(word in text for word in ("hello", "world")):
                raise ValueError("Expected diagnostic speech was not recognized")
            if not any(segment["words"] for segment in result["segments"]):
                raise ValueError("Word timestamps missing")
            return result
    raise ValueError("Unsupported diagnostic")


def main():
    parser = argparse.ArgumentParser()
    sub = parser.add_subparsers(dest="command", required=True)
    diag = sub.add_parser("diagnostic")
    diag.add_argument("kind", choices=["scene", "duplicate", "transcription"])
    scene = sub.add_parser("scene")
    scene.add_argument("input", type=Path)
    duplicate = sub.add_parser("duplicate")
    duplicate.add_argument("first", type=Path)
    duplicate.add_argument("second", type=Path)
    speech = sub.add_parser("transcription")
    speech.add_argument("input", type=Path)
    args = parser.parse_args()
    try:
        if args.command == "diagnostic":
            result = diagnostic(args.kind)
        elif args.command == "scene":
            from scene_detection.processor import detect_scenes
            result = detect_scenes(args.input)
        elif args.command == "duplicate":
            from duplicate_detection.processor import compare_images
            result = compare_images(args.first, args.second)
        else:
            from transcription.processor import transcribe
            result = transcribe(args.input, os.environ.get("WHISPER_MODEL", "base"))
        print(json.dumps(result, allow_nan=False))
    except Exception as error:
        print(f"Media analysis failed: {type(error).__name__}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
