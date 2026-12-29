# YouTube publishing

Publishing uses existing Studio render / clip jobs, private R2 exports, Neon
Prisma metadata, Google OAuth and the existing BullMQ media worker. No new
provider, credit purchase or public bucket is needed.

## Setup

From backend, using your configured Neon database:

    npx prisma migrate deploy
    npx prisma generate

Restart the API and existing media worker (`npm run worker`). Restart/build
the frontend. The worker needs FFmpeg, FFprobe, Python with faster-whisper,
and an explicitly downloaded local Whisper model (same setup as Studio
transcription). AI metadata requires a configured free text provider from
AI Models, with its current free-only confirmation. Cloud models receive
the transcript and the optional context only after the user consents.

## Workflow

1. Save a Studio project and complete a full render or selected clip export.
2. Open Publishing, select the completed export and open its draft. Drafts
   reuse the R2 object; they do not duplicate the video in storage.
3. Preview the actual export. Choose a free text model and optionally describe
   visuals/audience. Click Generate suggestions. FFmpeg extracts audio and
   local Whisper transcribes at most 10 minutes of the exported video.
   The selected model receives up to 8,000 transcript characters and proposes title, description, tags and hashtags.
   This is speech-based analysis, not automatic visual understanding or
   verified trend/keyword-volume research. Silent videos need visual notes.
4. Apply/edit the suggestions, choose category, visibility, audience, realistic
   synthetic-media disclosure and an optional JPEG/PNG thumbnail (max 2 MB)
   from the saved project's media. Save the draft.
5. Verify content rights and explicitly approve. Default visibility is Private.
   The server validates metadata and the connected channel, atomically claims
   the draft, and queues an upload. It does not publish automatically from AI.
6. For scheduling choose Private and a time at least 10 minutes ahead. The
   worker uploads privately and asks YouTube to schedule via publishAt. The
   page reports receipt of the upload, not that public playback is confirmed.
7. Check history and the returned YouTube video link. The local daily attempt
   count is not Google's live project quota. The separate YouTube channel uploads count uses the authenticated uploads playlist's reported total, including existing uploads visible to the granted authorization. It does not create local publishing receipts. The count refreshes on page load, manual refresh and a change in completed MomentGrid uploads; it is not polled during worker progress. Verify actual quota in Google Cloud.

Uploads have one attempt and no automatic retry because YouTube may accept
a video even if the network response is lost. If status is uncertain, check
YouTube Studio before rendering another export/draft. The worker records
a receipt only when YouTube returns a video ID. A thumbnail error does not
retry a successful video insert. Source exports must remain in R2 until the
upload completes. The same account/export opens the same draft.

Actual visibility, scheduled publication, Shorts classification and custom
thumbnails depend on YouTube eligibility and processing. YouTube API projects
may have upload restrictions. No live video is uploaded by the tests.
