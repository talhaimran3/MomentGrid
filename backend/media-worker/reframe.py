"""Bounded local face-based crop suggestions. No identity recognition or cloud calls."""
import json
import sys
import cv2
import statistics


def suggest(path, ranges):
    video = cv2.VideoCapture(path)
    detector = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_frontalface_default.xml")
    result = []
    try:
        for item in ranges[:25]:
            xs, ys = [], []
            for fraction in (0.15, 0.5, 0.85):
                time = item["start"] + (item["end"] - item["start"]) * fraction
                video.set(cv2.CAP_PROP_POS_MSEC, time * 1000)
                ok, frame = video.read()
                if not ok:
                    continue
                height, width = frame.shape[:2]
                if width > 640:
                    frame = cv2.resize(frame, (640, round(height * 640 / width)))
                gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
                faces = detector.detectMultiScale(gray, scaleFactor=1.1, minNeighbors=5, minSize=(30, 30))
                if len(faces) != 1:
                    continue
                x, y, w, h = faces[0]
                center_x = (x + w / 2) / gray.shape[1]
                center_y = (y + h / 2) / gray.shape[0]
                crop_width = min(1, height * 9 / 16 / width)
                crop_height = min(1, width * 16 / 9 / height)
                if crop_width < 1:
                    center_x = (center_x - crop_width / 2) / (1 - crop_width)
                if crop_height < 1:
                    center_y = (center_y - crop_height / 2) / (1 - crop_height)
                xs.append(max(0, min(100, center_x * 100)))
                ys.append(max(0, min(100, center_y * 100)))
            if len(xs) >= 2:
                result.append({"id": item["id"], "cropX": round(statistics.median(xs), 1),
                               "cropY": round(statistics.median(ys), 1)})
    finally:
        video.release()
    return result


if __name__ == "__main__":
    print(json.dumps(suggest(sys.argv[1], json.loads(sys.argv[2])), allow_nan=False))
