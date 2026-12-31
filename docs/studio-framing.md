# Studio framing and clip extraction

- New Ranking Studio projects use full-screen video with the rank list over the picture. Existing saved ranking settings are preserved.
- **Fill canvas** resets crop, zoom, position, rotation and flips on the selected clip. In Ranking Studio it also applies the shared full-screen ranking layout.
- **Fill all clips** applies cover and resets framing for the timeline after confirmation. The Ranking panel also has a full-screen layout preset that does not reset individual clip transforms.
- Matching source/canvas aspect ratios fill naturally in Fit mode. Use Cover to fill mismatched shapes, at the cost of cropping edges. Custom ranking layouts and intentional padding remain supported.
- The export starts with a warning when known layout geometry suggests substantial unused canvas. Source dimensions may not be known until an original asset has been loaded in the preview.
- The worker measures near-black or canvas-coloured border strips on decoded frames sampled twice per second, excluding nearly uniform frames. The quality report shows estimated affected-frame percentage and margins; this is a review warning, not a publishing blocker. It is heuristic, can mistake dark scenery for padding, and cannot guarantee detection of every short or differently coloured border.
- **Edited clip** extraction keeps existing clip edits and overlapping tracks without ranking graphics. **Original framing & audio** extracts the selected source time range, keeps its display aspect ratio, ignores speed, project effects and added tracks, and uses the existing normalized 30fps video/audio renderer. It is a re-encode, not lossless stream copying. Existing source borders are not cropped in this mode. A batch is limited to 10 minutes of original source footage. Video resolution is capped at the chosen 720p/1080p output limits without upscaling the display dimensions.
- All rendering runs in the existing worker using FFmpeg. No new provider, database migration, subscription or infrastructure is required. Restart both the backend and media worker after updating.

Tests: `cd frontend && node --test tests/framing.test.js`; `cd backend && TEST_FFMPEG=1 node --test tests/studio-render-timing.test.js tests/studio.test.js`.
