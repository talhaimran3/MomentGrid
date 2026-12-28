# MomentGrid Studio

Authenticated full-screen workspace at `/studio`. Home is the default authenticated route. Creation cards open Studio with the selected mode; Connections and GitHub Workspace remain accessible.

## Current implementation

- Four creation modes, local browser media library and clip selection.
- Import approved video/image files from disk or drag and drop. Media is added to the local timeline. No uploads or server changes.
- Video playback, seek, trim, split, remove, reorder and timeline undo/redo. Images use a five-second starting duration.
- Change aspect ratio, fit, canvas color, manual preview title/caption, text size/color, watermark, volume and mute. Ranking mode previews the selected clip's list position.
- Script notes are local. Layout is responsive.
- Media object URLs are revoked on unmount. A draft is not persisted, and leaving or refreshing discards it.

## Pending

No project database persistence, R2 upload, continuous multi-clip playback, real caption tracks, AI moments/scenes integration, voiceover, thumbnail creation, production rendering or publishing. Worker export is disabled intentionally; it cannot export the current draft yet.

## Verification

Run `npm ci` and `npm run build` from frontend/. For a manual smoke test, sign in with an authorized account and visit Studio. Import an approved MP4 or image, select the video, seek into its middle, split, undo and redo, move/remove a clip, enter preview text, switch aspect ratios and check the mobile layout. The export button should remain disabled. Check that Connections and GitHub Workspace still open.
