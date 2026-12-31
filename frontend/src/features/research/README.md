# Research and video discovery

The existing Research page searches public YouTube videos and channels using the official Data API. Searches are never sent to an AI model automatically, never download external media and never grant reuse rights.

- Filter by keyword/hashtag, date, region, minimum views, verified statistics and sort order.
- "Official" means direct platform API counts and a valid publication date, not independent webpage confirmation. Missing metrics remain unavailable.
- Results are ranked within the returned page, not a comprehensive platform-wide leaderboard.
- Providers panel reports configured credentials, the current day's last API attempt and the shared MomentGrid discovery allowance. It does not call external endpoints when refreshed.
- Statistics history is owner-scoped, records raw counts when a successful search returns a verified video, and expires after seven days. No inferred engagement score or cross-platform comparison.
- Shortlists remain page-session references. Studio links open Ranking or Clipping with your topic only; import permission-cleared footage separately.
- Existing AI research runs use the approved BullMQ/Redis pipeline and user-authored notes only.

See [provider validation and deployment](../../../../docs/video-discovery.md).
