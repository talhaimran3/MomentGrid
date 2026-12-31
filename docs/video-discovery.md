# Video Discovery and Research Engine
Validation date: 2026-12-31

## Provider validation

The repository requires official authorized platform APIs. An open-source license authorizes use of library code, not automated access to the platform, commercial collection, or reuse of videos.

| Candidate | Evidence | Decision |
| --- | --- | --- |
| YouTube Data API | Official keyword and channel search, server-side sort by viewCount, videos.list statistics. Existing integration supports API key or readonly OAuth. | Preserve existing authorized integration; live credentials were unavailable in this development environment. |
| TikTokApi | Unofficial Python wrapper; documented keyword, hashtag and trending functionality; browser sessions and optional msToken, not an official commercial API guarantee. No validated operating limit or authorization. | Disabled |
| TikTok Research API | Requires approval for non-profit research; video search uses archived data, statistics can lag ten days. | Disabled |
| Instagrapi | Unofficial/private endpoints; hashtag Reels search documented, authentication may be necessary, rate limits and hidden/missing counts possible. | Disabled |
| Instaloader | Unofficial Instagram metadata tool; no validated authorized commercial public-view-ranked search or reliable free limit. | Disabled |
| Meta Instagram API | Professional account permissions, app review/access requirements, hashtag discovery subject to rate limits. Insights require authorization; not verified as general public Reels view-count search. | Disabled |
| TikWM and other aggregators | Third-party data, no validated independent original-post match, commercial permissions, stable free quota or service guarantees. | Disabled |
| yt-dlp | Not an authorized platform-wide discovery API. | Not integrated |

Real search attempted: "Funny trampoline fails", TikTok and Instagram, 24–31 December 2026, minimum 100,000 views. Indexed third-party material referenced TikTok posts (including video IDs 7699421417015725325 and 7699794572137762062), but opening the original TikTok posts failed and direct searches were blocked. Instagram searches did not establish an original permalink with independently verified views and date. No qualifying post was verified, which does not mean no such posts exist. There was no direct SDK/API call with credentials for either platform, no authenticated scraping, and no bypass of access restrictions. Do not enable providers based on documentation alone.

Sources:
- https://github.com/davidteather/TikTok-Api/blob/main/examples/video_keyword_search_example.py
- https://davidteather.github.io/TikTok-Api/TikTokApi.html
- https://developers.tiktok.com/docs/en/about-research-api
- https://developers.tiktok.com/docs/en/research-api-faq
- https://github.com/subzeroid/instagrapi/blob/master/docs/usage-guide/hashtag.md
- https://github.com/subzeroid/instagrapi/blob/master/docs/usage-guide/media.md
- https://developers.facebook.com/docs/insights/overview
- https://developers.facebook.com/docs/graph-api/overview/rate-limiting/
- https://developers.google.com/youtube/data/determine_quota_cost
- https://developers.google.com/youtube/terms/developer-policies
- https://developers.google.com/youtube/terms/derived-metrics-policy

## Operating constraints

- No new paid service, package dependency or external provider. The local application cap is 30 attempted YouTube searches/day across manual, automation and daily production paths. It resets at midnight Pacific time and counts requests conservatively even on failure. The actual Google project quota and existing infrastructure allowances remain separate.
- One search page of up to 25 candidates and one batched details call; no automatic pagination or credential rotation.
- Seven-day raw count retention (shorter than YouTube's public-data 30-day maximum). Cleanup runs at API startup and hourly while the backend is active; expired history is never returned. Existing daily production discovery metadata is also stripped when expired. Keep the cleanup running; no indefinite competitor data archive.
- Historical snapshots are taken during successful searches; no background polling of competitor videos. No derived scores, AI analysis of API counts, cross-platform ranking or automatic competitor content ingestion.
- No automatic downloads or permission grants. Existing daily production and Studio workflows continue using rights-confirmed project assets.

## Deploy and test

From MomentGrid root:

```sh
cd backend
npm ci
npx prisma migrate deploy
npm run prisma:generate
npm test
cd ../frontend
npm ci
npm test
npm run build
```

Use the existing server environment and run the normal development command from the root. Apply the migration before making discovery requests; the quota gate fails closed if the database is unavailable. Do not apply the migration to a live database without the normal deployment review.

Smoke test in the authenticated Research page: search "Funny trampoline fails", select videos, last seven days, minimum 100,000 and most viewed, leave verified-only enabled. Verify the original YouTube link and raw API values; open Statistics history, repeat search and inspect the updated snapshots. Check the disabled Instagram and TikTok statuses. Open Ranking/Clipping Studio from the shortlist; verify no media was imported automatically.
