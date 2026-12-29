# Python media analysis worker

The Node.js BullMQ worker invokes Python for scene detection, image perceptual hashing, speech transcription and local Piper text-to-speech. Authenticated Studio jobs use validated local paths, project-scoped status and private R2 storage. No automatic publishing is included.

## Setup (from backend/)

```bash
python3 -m venv .venv-media
source .venv-media/bin/activate
pip install -r media-worker/requirements.txt
python -c "from faster_whisper.utils import download_model; print(download_model('base'))"
```

The last command explicitly downloads a free model (about 142 MB); no worker job automatically downloads it. Configure `MOMENTGRID_PYTHON_PATH` to the virtual environment interpreter, `WHISPER_MODEL=base` (or a local model directory), `MEDIA_WORK_DIR` to writable temporary storage. `WHISPER_MODEL` defaults to base; CPU int8 inference requires no paid API. Install FFmpeg with libx264 and the flite filter for synthetic speech diagnostics. User-media transcription uses PyAV and does not require flite.

Piper is used for local English voiceover generation. Download the MIT-licensed `en_US-ljspeech-medium` voice model and its JSON config into a local model directory:

```bash
mkdir -p .models/piper
curl -fL "https://huggingface.co/rhasspy/piper-voices/resolve/v1.0.0/en/en_US/ljspeech/medium/en_US-ljspeech-medium.onnx" -o .models/piper/en_US-ljspeech-medium.onnx
curl -fL "https://huggingface.co/rhasspy/piper-voices/resolve/v1.0.0/en/en_US/ljspeech/medium/en_US-ljspeech-medium.onnx.json" -o .models/piper/en_US-ljspeech-medium.onnx.json
curl -fL "https://huggingface.co/rhasspy/piper-voices/resolve/v1.0.0/en/en_US/ljspeech/medium/MODEL_CARD" -o .models/piper/MODEL_CARD
echo "6f52a751e2349abe7a76735eb09dc1875298c77ea2342ffd2fef79ff81b87f22  .models/piper/en_US-ljspeech-medium.onnx" | sha256sum -c -
export MOMENTGRID_PYTHON_PATH="$PWD/.venv-media/bin/python"
export PIPER_MODEL_PATH="$PWD/.models/piper/en_US-ljspeech-medium.onnx"
```

Set `PIPER_MODEL_PATH` in the environment used by the Node media worker. The model is about 64 MB; keep the `.onnx`, matching `.onnx.json` and `MODEL_CARD` together. The worker runs Piper offline and does not download models during a job. The Piper engine is GPL-3.0-or-later. The LJSpeech Medium model card identifies the LJSpeech dataset as public domain and says the voice was trained from scratch; voice rights come from the dataset and its training history, not from the engine license.

## Diagnostic commands

Start `npm run worker` manually in one terminal. From backend/ in a second terminal:

- `npm run queue:scene-test`
- `npm run queue:duplicate-test`
- `npm run queue:transcription-test`
- `npm run queue:status -- JOB_ID`

The Connections page reads each test's success/failure result (24-hour expiry) and worker heartbeat. This is not a production media-processing test. Temporary synthetic media is removed after each diagnostic. No video/audio or user content is stored in Redis by these jobs; only synthetic test results.

## Trusted local CLI

```bash
python media-worker/analysis_cli.py scene /path/to/approved-video.mp4
python media-worker/analysis_cli.py duplicate /path/to/first.png /path/to/second.png
python media-worker/analysis_cli.py transcription /path/to/approved-audio.wav
```

These return JSON to stdout. Studio's authenticated asset workflow supplies validated local paths, uploads generated media to private storage, persists job status and enforces resource limits. Image similarity is a heuristic and not yet video-level duplicate detection. GPU acceleration is not enabled.

## Tests

With the dependencies and model installed, start a local Redis instance and run from backend/:

```bash
TEST_MEDIA_ANALYSIS=1 TEST_WHISPER=1 TEST_REDIS_URL=redis://127.0.0.1:6379 npm run test:analysis
```

The integration test uses only loopback Redis and an isolated queue. Without opt-in flags, heavyweight diagnostics are skipped. Stop the worker when not testing and monitor Redis command usage.

To run the Piper integration test after installing the engine and downloading the voice model, from backend/:

```bash
TEST_PIPER=1 node --test tests/studio-voiceover.test.js
```

### Codespaces interpreter configuration

Set `MOMENTGRID_PYTHON_PATH=/workspaces/codespaces-blank/MomentGrid/backend/.venv-media/bin/python` in backend/.env (adjust for the actual checkout). The application-specific variable takes precedence over the legacy `PYTHON_PATH`. Codespaces may set the latter to a directory; if that happens, the worker uses the project’s executable .venv-media interpreter when available. Invalid explicit paths are rejected with a clear diagnostic. Do not use the resolved system Python symlink target because that bypasses the virtual environment. Restart all worker instances after changing configuration. The startup line displays the selected interpreter.
