# Studio and production update

The existing main branch architecture remains in place. No GPU service, paid inference, new paid subscription or database schema migration is introduced.

## Editor
- Responsive Studio docks: desktop resizable panels, focus preview, smaller-screen media/properties drawers.
- Drag video clips to reorder on desktop; use the move buttons on touch screens.
- Timing sliders, crop endpoint animation (Fill/crop), colour correction and export-only bass/treble. Existing fade transitions remain.
- Optional 360p proxy from the original uploaded video, rendered by the existing CPU media worker. Original media is always used for export. Proxy creation counts toward processing limits and can fail on large sources.
- Saved design templates and named project versions (metadata only, not copies of media). Use Projects to restore named versions; close any editor tabs before restoring.
- Search uploaded media, store source and licence notes, and discover Wikimedia Commons licence metadata. Review each file's licence and obtain authorized material yourself. No automated download.
- Installable online PWA shell; no private response or media cache.

## Automation Studio
Choose an existing saved project, multiple permission-cleared source ranges, speech or scene boundary analysis, target length, and ranking count where applicable. Analysis windows are capped at ten minutes, four source hours per run, and 48 windows. Candidates are selected by duration and boundaries, not actual visual understanding or predicted virality. Speech mode may use an explicitly reviewed free AI chain and local face crop suggestions. Ranking narration is optional; it uses Piper and Whisper, and blocks if narration is longer than the timeline or timings are unavailable. Without AI, narration is limited to literal rank labels and the user's topic.

Daily production uses the existing API process's minute timer and BullMQ worker. A saved schedule starts 3 or 4 draft attempts within each 24-hour window based on the chosen start time; an optional YouTube query discovers public metadata for review. No external footage is imported. It avoids previously selected ranges in the same project and can reuse existing analysis. Finite source material, worker sleep, quota, processing errors and existing project limits can reduce actual output. No catch-up flood after downtime. Pause/remove the schedule in Automation Studio. Publishing still needs draft and per-source publishing approvals.

## Publishing and performance
YouTube's returned scheduled publication time is recorded in the existing upload receipt. The UI distinguishes a confirmed response at submission from a schedule that needs review. Actual publication status must still be checked in YouTube Studio. Content Planner includes UTC due dates and requested upload dates. Analytics compares recent per-video watch metrics when authorized; it never claims a causal or guaranteed performance result.

## Scope and verification
The local GPU worker and team invitations remain untouched. Multi-channel routing requires a separate account and ownership decision before changing the current single connected channel. Studio V2 is online-only; no licensed stock files or copyrighted music are fetched by the app. The design presets and project versions are capped to avoid unbounded database storage. This change does not run automated tests or a live deployment.
