# Studio projects and processing

Studio still imports approved files into the browser without uploading immediately.
Select **Save project** to create a private project in Neon and upload files to R2.
After the first successful save, metadata edits autosave; newly imported files require
another explicit save. Reopen, rename, and delete projects from Studio / Projects.
Projects are restricted to the authenticated account email. Private media URLs expire
after 15 minutes and open Studio refreshes them periodically.

## Setup (existing services only)

From backend:
```sh
npm ci
npx prisma generate
npx prisma migrate deploy
npm run start
```
Configure the existing DATABASE_URL, JWT_SECRET, R2 credentials and REDIS_URL.
Run the separate media worker with the same database/storage/queue configuration:
```sh
python -m pip install -r media-worker/requirements.txt
npm run worker
```
FFmpeg, FFprobe, Python and FFmpeg's drawtext/libx264/AAC support must be present.
For transcription explicitly pre-download the Faster-Whisper model identified by
WHISPER_MODEL into the worker's cache. The worker runs offline and does not call paid AI APIs.
Keep credentials and private media out of Git. Apply the migration before using Studio
on the deployed backend; changes do not provision any services or upgrade a plan.

## Editing and jobs

- Video/image clips remain sequential with existing trim, split, move, undo/redo controls.
- Audio and voiceover tracks accept imported audio with timeline start/end, source offset and volume.
- Timed captions and overlays can be added and edited independently. Their timing is project-relative,
  so after moving or trimming the primary clip, adjust timed tracks as needed.
- Select a video and open Inspector > Text > Transcribe selected clip. After completion,
  choose Add word captions. The result uses selected-clip trim and word timestamps.
- Inspector > Export selects 720p or 1080p MP4. Export saves the current edit, then processes
  the snapshot in BullMQ. A completed job exposes a signed download. Waiting jobs can
  be cancelled; running jobs cannot. Failed jobs can be resubmitted.
- Limits: 10 workspace projects, 30 source assets per project, 50 MB each, 250 MB source
  media and 250 MB cumulative exports per project, 10-minute timeline, 20 jobs/project.
  These are application safeguards, not a billing guarantee. Monitor shared service usage
  and keep free-tier limits enabled. Browser preview approximates FFmpeg composition.

## Verification

```sh
cd backend
TEST_FFMPEG=1 node --test tests/studio.test.js
npm test
cd ../frontend
npm run build
```
The real FFmpeg test uses generated test media and an in-memory storage/database fixture;
it does not use real R2, Neon or Redis. Run live service smoke tests separately after deployment.
