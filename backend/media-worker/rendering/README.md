# Rendering

The Node.js BullMQ worker runs a synthetic FFmpeg rendering diagnostic in `backend/src/integrations/media/ffmpeg.js`.

It generates a one-second, silent, 360 × 640 H.264 MP4, validates the output using FFprobe, and removes the temporary file. Install FFmpeg with the libx264 encoder and FFprobe on the worker host. Set `FFMPEG_PATH`, `FFPROBE_PATH` and a writable `MEDIA_WORK_DIR` if needed.

From `backend/`, run `npm run worker` in one terminal and `npm run queue:render-test` in another. Check the returned job ID with `npm run queue:status -- JOB_ID`. The Connections page reports the last verified synthetic rendering result for up to 24 hours. No user media is read or uploaded.

Clipping, scaling, concatenation, subtitles and rendering of authorized user assets remain pending.
