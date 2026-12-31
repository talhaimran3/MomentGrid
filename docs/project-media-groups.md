# Project media and independent edit groups

## Workflow

1. Projects → New project → name/folder → Create project. The project browser opens without starting Studio.
2. Add videos, images or audio to the shared private R2 library. Use Preview, Rename or Delete. Edit opens/reopens a separate saved timeline for the selected video/image.
3. For a source longer than the 10-minute timeline limit, the media edit opens in Clipping with the source selected. Add relevant ranges instead of importing the entire source into the timeline.
4. In Clipping or Ranking Tools, check clips and save them to a new or existing ranking group. The source timeline remains intact. The group selector saves pending edits before switching to another group. Each group has its own clip list, rank assignments, tracks, styling, script and export jobs; all share source asset IDs and storage.
5. Export or analyze the selected timeline. Minimizing the clip export dialog doesn't cancel the job. The workspace background-job tray displays status and completed export links. Continue editing while processing; the existing one-active-job-per-project and quota limits remain.
6. Each project can hold up to 20 individual media/ranking groups. Creating a group from selections copies clip references and source-linked captions; independent narration, audio and overlays are not copied because their project-relative timings may no longer be valid. Review ranks and apply countdown before export.

Deletion is intentionally conservative: remove timeline/group references and saved versions before deleting their shared media. Active processing and outstanding upload URLs prevent deletion. Linked proxy output is cleaned up with an unused source. Group deletion retains the source files and completed exports. If an R2 delete fails, unavailable media and its quota reservation remain for retry. Concurrent editors receive a conflict rather than silently overwriting another save.

## Styling reference

The supplied RankReel snapshot declares Outfit Variable, IBM Plex Mono and title families Archivo Black, Rubik, Anton and Bebas Neue. The archived WOFF2 payloads are error responses, not reusable fonts. Its bundle includes Canvas 2D drawing, text measurement/strokes, document font readiness, captureStream and MediaRecorder. The sample export uses heavy title outlines, a rank badge and bright highlights, but the title overlaps pre-existing source text. MomentGrid uses its own existing color system and FFmpeg worker, with clearer UI typography, tabular time labels, reduced-motion-aware transitions and an explicit bold outlined title preset. No reference code, icons, or font assets are copied.

## Deployment

A nullable StudioJob.groupId column associates worker jobs with a saved edit group. Run `npx prisma migrate deploy` and `npx prisma generate` in backend before restarting API and worker. Old projects/jobs retain the main timeline (null group ID). No new external service or paid API is introduced.
