from faster_whisper import WhisperModel


def transcribe(path, model_name="base"):
    # Model must be downloaded explicitly before starting the worker.
    model = WhisperModel(model_name, device="cpu", compute_type="int8",
                         cpu_threads=2, local_files_only=True)
    segments, info = model.transcribe(str(path), word_timestamps=True, beam_size=1)
    return {
        "language": info.language,
        "segments": [{"start": segment.start, "end": segment.end,
                      "text": segment.text.strip(),
                      "words": [{"start": word.start, "end": word.end,
                                 "text": word.word.strip()}
                                for word in (segment.words or [])]}
                     for segment in segments]
    }
