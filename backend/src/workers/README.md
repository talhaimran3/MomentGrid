# Workers

Run `npm run worker` from backend/ to manually start the BullMQ diagnostic consumer. It uses concurrency 1, records progress and emits a Redis heartbeat with a 90-second TTL. Ctrl+C or SIGTERM closes it gracefully. It is not started by the API.

The diagnostic job validates the queue lifecycle only. Research, transcription, analysis, FFmpeg rendering, R2 uploads and publishing processors remain unimplemented. Add those only after defining each approved media workflow, durable job state, retry safety, timeouts and temporary-file cleanup.

Keep continuous hosting disabled until Redis usage and the £0 infrastructure budget have been reviewed.
