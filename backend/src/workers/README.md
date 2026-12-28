# Workers

Run `npm run worker` from backend/ to manually start the BullMQ diagnostic consumer. It uses concurrency 1, records progress and emits a Redis heartbeat with a 90-second TTL. Ctrl+C or SIGTERM closes it gracefully. It is not started by the API.

The queue diagnostic validates the queue lifecycle. `npm run queue:render-test` runs FFmpeg and FFprobe on the worker to generate and validate a one-second silent 360 × 640 H.264 MP4. It deletes the temporary file and saves a diagnostic result in Redis for 24 hours. Python scene detection, transcription and image similarity processors are available as trusted local CLIs and synthetic queue diagnostic jobs; see ../../media-worker/README.md. Research, authorized asset workflows, rendering of user media, R2 uploads and publishing processors remain unimplemented. Add those only after defining each approved media workflow, durable job state, retry safety, timeouts and temporary-file cleanup.

Keep continuous hosting disabled until Redis usage and the £0 infrastructure budget have been reviewed.

Install FFmpeg and FFprobe on the worker host (including the libx264 encoder). Set `FFMPEG_PATH` and `FFPROBE_PATH` if they are not on PATH, and configure a writable `MEDIA_WORK_DIR`. Test with `TEST_FFMPEG=1 npm run test:ffmpeg` in backend/. The web service does not need FFmpeg installed.
