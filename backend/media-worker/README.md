# Python media worker

This optional Python component will be invoked by Node.js worker processes, not exposed as another public web server.

Set up Python 3.11 or 3.12 in a virtual environment and install dependencies from requirements.txt. Install FFmpeg on the host and configure FFMPEG_PATH. On a compatible NVIDIA machine, configure CUDA/cuDNN and compatible CTranslate2 dependencies before choosing GPU processing. Default to CPU until validated. The RTX 3070 hardware is not tested by this repository scaffold.

Planned commands: scene detection, transcription, perceptual duplicate matching, frame analysis and clipping/rendering. Each implementation should accept explicit input/output paths, use structured JSON, return meaningful exit codes, and operate only on authorized media.
