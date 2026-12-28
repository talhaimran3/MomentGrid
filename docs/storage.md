# Storage design

Neon PostgreSQL stores structured metadata (users, channels, sources, moments, jobs, approvals, publishing data). The bytes of videos, audio, thumbnails and exports belong in private Cloudflare R2. Browser uploads should go directly to object storage with time-limited server-generated PUT URLs; authorized playback/download uses GET URLs.

Store an opaque object key, original filename, content type, byte size, owner/channel and upload state in PostgreSQL. Do not store a signed URL as a permanent database identifier.

Proposed object-key layout:
```
channels/{channelId}/sources/{assetId}/original
channels/{channelId}/clips/{clipId}/video.mp4
channels/{channelId}/projects/{projectId}/assets/...
channels/{channelId}/exports/{exportId}/video.mp4
```

Allow only server-generated keys, validate channel/project authorization before signing, enforce upload size limits, validate completed uploads and media format, and keep the bucket private. Configure bucket CORS for the exact frontend origin. Video workers should fetch to per-job temporary directories and upload verified results before returning success. Large uploads may need multipart support; the initial adapter only signs individual object requests and is not exposed through routes.

Add usage reporting, configurable retention, explicit deletion approval and provider-independent media records in later work. Local disk storage can be added as an optional adapter without changing user-facing functionality.

For official R2 configuration: https://developers.cloudflare.com/r2/examples/aws/aws-sdk-js-v3/ and https://developers.cloudflare.com/r2/objects/upload-objects/.
