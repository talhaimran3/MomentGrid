# Python media worker

This Python component is intended to run in a separate cloud background worker, invoked by Node.js BullMQ consumers, not exposed as another public web server. The worker downloads approved assets from private cloud storage, uses temporary disk for processing, checks its output, uploads the result, and removes temporary files.

Set up Python 3.11 or 3.12 in a virtual environment and install dependencies from requirements.txt. Install FFmpeg on the host and configure FFMPEG_PATH. Start with cloud CPUs. Optional on-demand cloud GPU acceleration requires compatible CUDA/cuDNN and CTranslate2 dependencies. A personal RTX 3070 is not required.

Planned commands: scene detection, transcription, perceptual duplicate matching, frame analysis and clipping/rendering. Each implementation should accept explicit input/output paths, use structured JSON, return meaningful exit codes, and operate only on authorized media.
