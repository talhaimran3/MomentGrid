# Studio compatible previews and export sizes

The original source is kept in private R2 and remains the input for exports.
MP4/MOV uploads are inspected for common video codecs using bounded container
metadata reads; unknown formats still use browser metadata. For known difficult
codecs or an original that advances without decoded frames, Studio requests
a compatible H.264 preview once the source is saved. The selected source must
be at most 10 minutes for automatic generation; longer sources can be requested
manually. Failed/cancelled jobs require an explicit retry instead of looping.
Existing sources without codec metadata can use the playback failure detector
or the Create compatible preview button.

The existing project worker, job tray, storage reservation, project job cap,
50 MiB proxy limit and one-active-job-per-project rule are unchanged. Preview
generation is a background job; other non-worker editing remains available.
The UI displays source codec when known, waiting/active progress, failure status,
and a refresh control for media URLs. Media cards and timeline seek thumbnails
prefer the H.264 proxy when present. Users can switch back to the original.

Proxy encoding uses even dimensions and yuv420p pixel format. The 480p/720p/1080p
export options use 480x854, 720x1280 or 1080x1920 on vertical canvases; landscape
swaps dimensions, and square uses the selected edge. Original-framing export
remains limited to source dimensions rather than upscaling. MP4 final rendering
uses CRF 23 instead of 21 to reduce file size; audio settings are unchanged.
No additional provider, subscription, database migration or paid service is added.
Existing storage and worker requirements still apply. Browser decoding and
live R2 access depend on the user's environment.

Regression commands:
```sh
cd frontend
node --test tests/media-compatibility.test.js tests/framing.test.js
cd ../backend
TEST_FFMPEG=1 node --test tests/studio-preview.test.js tests/studio-render-timing.test.js
```
