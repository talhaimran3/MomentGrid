# Studio projects and processing

Studio imports approved files into the browser without uploading immediately.
Select **Save project** to create a private project in Neon and upload files to R2.
Metadata edits autosave after the first successful save; new media requires explicit save.
Reopen, rename, and delete projects from Studio / Projects.
Projects are restricted to the authenticated account email. Private media URLs expire
after 15 minutes and open Studio refreshes source URLs periodically.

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
Apply both Studio migrations before use. No additional services or plan upgrades are provisioned.

### Source media uploads

All Studio source media files use a direct private Cloudflare R2 PUT with a
15-minute signed URL. The browser first requests an authenticated upload reservation;
the backend validates the project owner, MIME type, file size and project quota before
signing the upload. The signature constrains content type, content length and the
no-overwrite condition. A server-side HEAD check is required before the asset becomes
usable. Video bytes do not pass through Express or the Codespaces forwarded port.
Configure bucket CORS for the exact frontend origin(s), including Codespaces if used:

```json
[
  {
    "AllowedOrigins": ["https://your-frontend-origin.example"],
    "AllowedMethods": ["PUT", "GET", "HEAD"],
    "AllowedHeaders": ["Content-Type", "If-None-Match"],
    "MaxAgeSeconds": 3600
  }
]
```

Replace the illustrative origin; do not enable public bucket access. The browser
supplies the signed Content-Length from the File body automatically. Retry failed
uploads from the same Studio session. Project deletion waits for issued upload URLs
to expire, preventing stale links from recreating deleted files.

## Clipping Studio (long to short)

1. From Dashboard enter Clipping Studio. Import authorized source video(s) in Media.
2. Open Clipping, select the source and set In/Out using the native video preview or
   numeric seconds. Add multiple independent ranges without copying the source.
3. Optionally split the range into equal intervals or scan up to ten minutes for scene
   boundaries using the existing offline PySceneDetect worker. Review detections manually.
4. Select a clip to trim/split, reframe, zoom, set speed/volume, caption and add audio.
5. Use Download clip for an individual MP4 or WebM, or check up to 20 clips and
   Export selected as separate MP4s, preserving intersecting timed tracks with corrected time offsets.
   A ZIP containing the individual exports is offered when it also fits the storage quota.
6. Use selected in Ranking Studio builds a compilation from the chosen ranges in the
   same project. Unselected source assets remain available. Undo restores the prior edit.

## Ranking Studio (short to long)

1. Import clips from Media or use ranges from Clipping. Open Ranking.
2. Assign unique ranks independently of the playback order. Drag cards, use arrows,
   or sort countdown/ascending/shuffle; ranks do not change when reordered.
3. Edit per-clip rank labels and captions, target-duration planner, separate highlighted
   title line, font, active/revealed/hidden colors, video band and list positions.
4. Reveal labels progressively, or show the whole list. The active rank is highlighted.
   Mark an imported image/video as Intro / cover or Outro to exclude it from the rankings.
5. Clip inspector supports crop, zoom, fit, speed, volume and fade through black.
   Choose Play entire timeline to preview playback. Export MP4 at 720p or 1080p (default).
   Video/audio are rendered by FFmpeg, with list and titles burned in.
6. Timed audio/caption/overlay tracks remain project-relative; recheck timing after
   reordering, speed or trim changes. Preview is approximate, not pixel-identical.

## Limits and job behavior

- 10 workspace projects, 30 source assets per project, 400 MiB per source file,
  500 MiB cumulative source media per project, four hours per source.
- 10-minute assembled timeline, 100 clips (20 total in Ranking), 20 selected clips
  per batch, 20 jobs per project, 250 MiB cumulative exported objects per project.
- These bounds target the existing free infrastructure, not a billing guarantee.
  Large high-bitrate files still require compression or shorter authorized sources.
  Monitor aggregate existing bucket usage and free service quotas.
- Select a video and open Inspector > Text > Transcribe selected clip. After completion,
  choose Add word captions. Word timestamps are adjusted for clip speed.
- Waiting jobs can be cancelled; active jobs cannot. Failed jobs can be resubmitted.
  Previous jobs and fresh signed download links are available in the inspector.
- Scene detection is not AI highlight scoring. AI ranking/viral detection and automatic
  subject tracking are intentionally deferred. There is no automatic publishing.

## Verification

```sh
cd backend
TEST_FFMPEG=1 node --test tests/studio.test.js
TEST_FFMPEG=1 npm test
cd ../frontend
npm test
npm run build
```
Worker tests use synthetic media with mock storage/database. Live R2 upload/CORS,
Neon migrations, Upstash, Faster-Whisper and PySceneDetect require deployment smoke
tests with the actual configured services.

### Timeline split and selected-clip download

- Imported videos and images that fit the existing 10-minute / clip-count limits
  are added to the timeline automatically, including in Clipping Studio. Longer
  sources remain in the media library for range extraction.
- Select a video and move the preview or timeline playhead inside it, then press
  Split. At the start/end, Split opens a precise source-relative timestamp dialog.
  Both pieces retain the original clip settings and support undo/redo.
- Select a timeline clip and press Download clip (also in Inspector → Export).
  Choose MP4 (H.264/AAC) or WebM (VP9/Opus) and 720p or 1080p. The existing
  FFmpeg queue renders only that clip, including its edits and overlapping tracks,
  without compilation ranking graphics. Download starts when the job completes,
  with a manual link available in the dialog and Inspector.
- The playback volume slider and mute button control the same project video
  volume as Inspector → Audio, including exports. Separate audio/voiceover track
  volume remains independent.
- Timeline zoom and playhead changes are local UI controls. Existing storage,
  job-count, source-size and project-duration limits still apply.

### Inspector layout

The Inspector separates per-clip changes (Timing, Transform & crop, Clip audio,
Name & captions) from Project settings (Canvas, Titles & captions, Text appearance,
Project audio, Branding). Export contains output options and processing/download
history. Each view remembers its expanded property section; click the section
heading to collapse it. A processing shortcut stays visible while jobs exist.
On mobile the same controls use larger touch targets, and the desktop Inspector
continues to scroll within its resizable sidebar. All existing edit callbacks,
job actions, and export settings remain unchanged.
