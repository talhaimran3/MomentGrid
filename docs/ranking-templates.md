# Ranking Studio templates

Open Studio, choose Ranking Videos, and open Ranking Tools. A applies a descending list; B shows the active rank with a segmented progress indicator. Both apply countdown order with #1 last, with a confirmation if independent tracks need review. Classical layout remains available and existing documents without a template retain their visual style.

- Select a clip, move the preview playhead to the opening action, and add a 0.5 or 1 second teaser. The copy is unranked and does not remove the original. Teasers are limited by the project and available source duration.
- Import an authorized sound effect using Media, then select it in Ranking Tools and add it at the playhead. The existing Audio lane supports trimming and volume. Original audio remains unless manually muted.
- In the inspector, use Zoom and End zoom for an animated punch-in. Existing crop controls are retained.
- Preview-only safe-area guides are optional. The renderer uses the same template, active-rank fade-in and progress state. Export preflight warns about ascending order, unsafe rank placement, likely generated text overlap, and unused canvas; warnings can be overridden intentionally.
- Use the timing planner to target a duration; no automatic removal of reactions or pauses is performed.
- Source captions already burned into the pixels cannot be reliably detected or moved by this feature. Review the video manually. Safe-area guides are approximate, not a platform-specific guarantee.
- No external AI, paid API, or Prisma migration is required. Restart the web and media worker processes after pulling.
