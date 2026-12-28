from scenedetect import ContentDetector, detect


def detect_scenes(path):
    scenes = detect(str(path), ContentDetector(), start_in_scene=True)
    return [{"start": start.get_seconds(), "end": end.get_seconds()}
            for start, end in scenes]
