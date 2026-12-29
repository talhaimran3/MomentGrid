# MomentGrid — Project Context and Architecture

## 1. Project overview

MomentGrid is a cloud-based, AI-powered video research, clipping, editing and content automation platform. The objective is to automate as much of the content production process as possible while maintaining human approval before publishing.

- **Owner:** Talha Imran Baig
- **GitHub:** https://github.com/talhaimran3/MomentGrid
- **Development branch:** `main`
- **Application type:** Responsive full-stack web application accessible from desktop and mobile browsers.
- **Development environment:** GitHub Codespaces.
- **Initial infrastructure budget:** £0/month. No paid services, commitments or automatic upgrades without approval.
- **Hardware:** Cloud-first; do not depend on the user's personal PC, office computer or RTX 3070. Local storage and GPU execution may be optional future providers.
 
## 2. Final technology stack

| Component | Technology | Purpose |
|---|---|---|
| Frontend | React.js + Vite | Responsive web interface |
| Backend | Node.js + Express | REST API and orchestration |
| Database | Neon PostgreSQL | Persistent application data |
| ORM | Prisma | Database management |
| Background jobs | BullMQ | Processing queues and retries |
| Redis client | ioredis | Secure TCP/TLS connection |
| Managed Redis | Upstash Redis | Queue storage |
| Scheduling | Node-cron | Automated scheduled tasks |
| Cloud storage | Cloudflare R2 | Videos, clips and exports |
| Storage SDK | AWS SDK v3 | S3-compatible R2 integration |
| YouTube research | YouTube Data API v3 | Trends, channels and statistics |
| Advanced research | vidIQ (optional) | Competitors and content strategy |
| Video processing | FFmpeg | Cutting, merging and rendering |
| Scene detection | PySceneDetect | Detect scene changes |
| Speech transcription | Faster-Whisper | Transcription and timestamps |
| Duplicate detection | OpenCV / perceptual hashing | Identify repeated footage |
| AI analysis | Gemini / OpenAI | Video analysis and content strategy |
| Local AI | Ollama (optional, future) | Alternative AI provider |
| Authentication | JWT + Google OAuth 2.0 | Secure account access |
| Publishing | Official platform APIs | Upload approved content |
| Frontend hosting | Netlify (proposed) | Static web hosting |
| Backend hosting | Render (proposed) | Express web service |
| Processing workers | Separate cloud workers | CPU-intensive video processing |
| Version control | GitHub | Source code |
| Development environment | GitHub Codespaces | Cloud development |

## 3. System architecture

```mermaid
flowchart TD
  UI[Desktop or mobile browser: React + Vite] --> API[Node.js + Express REST API]
  API --> DB[(Neon PostgreSQL via Prisma)]
  API --> QUEUE[BullMQ queue producer]
  CRON[Node-cron scheduler] --> QUEUE
  QUEUE --> CLIENT[ioredis TCP/TLS]
  CLIENT --> REDIS[(Upstash Redis)]
  REDIS --> WORKERS[Separate cloud processing workers]
  WORKERS --> TOOLS[FFmpeg / PySceneDetect / Faster-Whisper / OpenCV]
  API --> R2[(Private Cloudflare R2)]
  WORKERS --> R2
  UI -->|Authorized signed URLs| R2
  API --> RESEARCH[YouTube Data API / optional vidIQ]
  WORKERS --> AI[Gemini / OpenAI analysis]
  API --> APPROVAL[Human review and approval]
  APPROVAL --> PUBLISH[Official publishing APIs]
  PUBLISH --> SOCIAL[YouTube / TikTok / Instagram]
```

- Neon holds users, channels, projects, moment metadata, approvals and durable application records.
- R2 holds authorized source videos, intermediate clips and final exports; keep the bucket private.
- Upstash holds job queue state, not media files.
- The Express API coordinates jobs; long-running processing belongs in separate cloud workers.
- Users can access the service from any browser, without leaving their own PC running.

## 4. Core application modules

| Module | Functionality |
|---|---|
| Dashboard | Production progress, workload and performance |
| Trend research | Search public YouTube video metadata by keyword, relevance, publication date and view-count order using the official YouTube Data API |
| Channel research | Discover channels and inspect each channel's publicly available statistics individually; do not build cross-channel aggregates |
| Strategy engine | Recommend topics, categories and content ideas |
| Source library | Manage authorized source videos |
| Moment detection | Identify potentially viral timestamps |
| Moment ranking | Score and rank detected moments |
| Clip extraction | Download individual extracted clips |
| Video editor | Trim, rearrange, caption and format clips |
| Compilation generator | Combine approved clips into themed videos |
| Facts engine | Research, verify and generate fact-based content |
| Human approval | Approve or reject content before publishing |
| Content planner | Daily, weekly and monthly workloads |
| Publishing | Publish approved videos via official APIs |
| Analytics | Monitor content performance |
| Connections | Check external service availability |
| Usage management | Monitor free allowances and estimated costs |

## 5. Content production channels

| Channel | Content type | Format |
|---|---|---|
| Ranking channel | Top 5, Top 10, funniest moments, fails | Shorts and compilations |
| Interesting facts channel | Verified facts, science, history, educational content | Faceless original videos |
| Clipping channel | Authorized creator, podcast and campaign clips | Individual viral Shorts |

Target audience: international, English-speaking viewers. Keep separate channel strategies, schedules and analytics. The existing YouTube channel provided for reference is ClipGrid (`UCQBw2mKfu1iHiXScihMaYRw`).

## 6. Research and production workflow

```mermaid
flowchart TD
  A[Find trending content] --> B[Analyze competing channels]
  B --> C[Recommend content strategy]
  C --> D[Acquire authorized source footage]
  D --> E[Analyze video and audio]
  E --> F[Identify viral moments]
  F --> G[Rank moments]
  G --> H[Human review]
  H --> I{Approved?}
  I -->|No| J[Revise or reject]
  I -->|Yes| K[Trim and arrange clips]
  K --> L[Render finished video]
  L --> M[Final human approval]
  M --> N[Schedule and publish]
  N --> O[Analyze performance]
  O --> A
```

### Research output

| Video | Channel | Views | Likes | Comments | Published date | Category |
|---|---|---:|---|---|---:|---|

### Moment detection output

| Moment | Source | Timestamp | Duration | Download |
|---|---|---|---|---|

### Ranking output

| Rank | Timestamp | Duration | Moment and why it works |
|---|---|---|---|

### Supported workflows

- **Long to short:** Extract individual viral moments from long source videos.
- **Short to long:** Combine approved short clips into themed compilations.
- **Short to short:** Reformat and edit authorized clips.
- **Facts to video:** Verified research, original scripting, narration and visuals.

Only use footage with appropriate permission, ownership or licensing. Use public competitor metadata for research rather than downloading competitors' videos without authorization. Do not infer private retention or engagement analytics from public metadata. Avoid recognizable copyrighted music unless the user has provided authorized material; use original or licensed audio.

## 7. Production targets

| Metric | Daily | Weekly (7 days) | Monthly (30 days) |
|---|---:|---:|---:|
| Source videos analyzed | 3–4 | 21–28 | 90–120 |
| Source footage | 3–4 hours | 21–28 hours | 90–120 hours |
| Finished videos | 3–4 | 21–28 | 90–120 |
| Finished video duration | Approximately 60 seconds each | — | — |

These are targets across the operation, not measured processing capacity or guaranteed output. Adjust workload by active channels and available processing resources.

**Standard Shorts export:** 1080 × 1920, 9:16, MP4, H.264 video and AAC audio.

## 8. Repository structure

```text
MomentGrid/
├── backend/
│   ├── prisma/
│   ├── src/
│   │   ├── config/
│   │   ├── integrations/
│   │   ├── middleware/
│   │   ├── modules/
│   │   ├── queues/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── scheduler/
│   │   ├── workers/
│   │   ├── utils/
│   │   ├── app.js
│   │   └── server.js
│   ├── media-worker/
│   ├── tests/
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   └── package.json
├── docs/
├── AGENTS.md
├── compose.yaml
├── .gitignore
└── README.md
```

## 9. Current implementation status

Status as of 28 December 2026, based on the preceding development work. Recheck the latest GitHub branch before making changes.

| Service | Configuration | Status |
|---|---|---|
| GitHub | `talhaimran3/MomentGrid` | Active |
| Codespaces | Cloud development | Active |
| Cloudflare R2 | `momentgrid-media` | Bucket verified; private access configuration verified |
| Upstash Redis | `moment_grid` | Database identified by user; backend connection pending live verification |
| Neon PostgreSQL | Selected database provider | Connection unverified |
| Connections dashboard | Frontend and backend diagnostics | Implemented; protected by the Google/JWT application session |
| BullMQ | Lazy queue producer | Implemented; no continuous worker active |
| Redis configuration | ioredis TCP/TLS | Implemented |
| Automated tests | Configuration and mocked diagnostics | 5/5 passed; no live Redis test |
| Authentication | JWT and Google OAuth | Implemented; Google identity login is separate from optional YouTube channel authorization |
| Cloud media workers | FFmpeg and Python tools | Pending implementation |
| Automated publishing | Official platform APIs | Pending implementation |

Latest verified commit from the Redis/BullMQ update: `74631101cb49984113667e0dfc93e913baae9db2`.

### Redis architecture

```text
Node.js → BullMQ → ioredis → Upstash Redis
```

Do not install the Upstash REST SDK unnecessarily. Use a single server-side `REDIS_URL` for BullMQ. The Upstash TCP connection URL uses TLS (`rediss://`). Do not use a REST URL or REST token as the BullMQ connection configuration. Keep eviction and automatic paid upgrades disabled for the queue database. Monitor command usage because BullMQ workers can consume commands even while idle.

### Server environment configuration (placeholders only)

```dotenv
NODE_ENV=development
PORT=5000
FRONTEND_ORIGIN=
DATABASE_URL=
REDIS_URL=
STORAGE_PROVIDER=r2
R2_ENDPOINT=
R2_BUCKET=momentgrid-media
R2_ACCESS_KEY_ID=
R2_SECRET_ACCESS_KEY=
JWT_SECRET=
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GOOGLE_REDIRECT_URI=
YOUTUBE_API_KEY=
VIDIQ_ENABLED=false
GEMINI_API_KEY=
OPENAI_API_KEY=
```

The R2 endpoint should be the account-level S3 endpoint without the bucket name appended. Real credentials must remain in the ignored `backend/.env` file or hosting secret settings, never in GitHub. Keep development ports private; authenticate and authorize diagnostics before making them available in production.

## 10. Development instructions

- Inspect the existing repository and `AGENTS.md` before modifying anything.
- Use `main` unless instructed otherwise.
- Keep frontend and backend directories separate.
- Write simple, beginner-friendly JavaScript and Python.
- Preserve existing functionality; do not change business logic without understanding it.
- Maintain a mobile-responsive interface.
- Keep credentials in private server-side environment variables. Never commit secrets.
- Use authorized footage, original content and official platform APIs.
- Require human approval before publishing.
- Prioritize free-tier services and open-source software.
- Never activate paid plans or automatic upgrades without approval.
- Monitor API usage, Redis commands, storage capacity and processing costs.
- Do not rely on a personal computer or RTX 3070 for cloud operation.
- Verify changes through actual tests and distinguish planned features from implemented ones.
- Ask before making significant architectural decisions.

**Budget caveat:** £0 is the initial infrastructure target, not a guarantee that AI inference, continuous cloud workers and rendering at the target production volume can operate indefinitely for free. Do not provision paid resources unless the user explicitly approves. Prefer on-demand/manual processing and measure real usage before expanding automation.

## 11. Recommended development roadmap

| Phase | Priority | Deliverable |
|---|---|---|
| 1 | P0 | Infrastructure connections and authentication |
| 2 | P0 | YouTube public video discovery and channel research (basic) |
| 3 | P0 | AI content strategy engine |
| 4 | P0 | Media uploads and source management |
| 5 | P0 | Scene and viral moment detection |
| 6 | P1 | Clip extraction and individual downloads |
| 7 | P1 | Human approval and video editing |
| 8 | P1 | Compilation generation and rendering |
| 9 | P1 | Weekly and monthly production planning |
| 10 | P2 | Interesting facts content engine |
| 11 | P2 | Automated publishing |
| 12 | P2 | Analytics and strategy optimization |


## 12. YouTube research module — initial scope

### Objective

Build a basic, read-only YouTube research area inside the existing MomentGrid application. It supports two workflows:

1. **Video discovery:** search public videos by keyword and inspect the public metadata returned by YouTube.
2. **Channel discovery:** search for channels and inspect the public statistics for an individual channel.

This is a research feature, not a replacement for YouTube, a third-party analytics product, or an automated content-downloading service. Keep it separate in the frontend from video processing and publishing. Do not create a separate microservice or introduce another database for this feature.

### Approved data source and libraries

- **Primary source:** official YouTube Data API v3.
- **Backend client:** reuse the existing Google APIs Node.js client/dependency if it is present in the current implementation. Verify package availability before adding dependencies.
- **Credential:** reuse the server-side `YOUTUBE_API_KEY` environment variable for public Data API requests. Never expose the key to the browser or commit it.
- **Authentication distinction:** Google OAuth is separate from the API key. Public video and channel metadata requests generally use the API key. OAuth is required for private user data and YouTube Analytics API reports for the channel owner.
- Do not use Invidious, YouTube.js internal endpoints, undocumented YouTube endpoints, scraping, or other unofficial access methods as production data sources. Open-source status does not make an unofficial access method authorized under YouTube's developer policies.
- Do not use yt-dlp or similar download tools to acquire competitor footage. Source footage must be owned, licensed, or otherwise authorized.

Official documentation:
- YouTube Data API: https://developers.google.com/youtube/v3
- Search list: https://developers.google.com/youtube/v3/docs/search/list
- Videos list: https://developers.google.com/youtube/v3/docs/videos/list
- Channels list: https://developers.google.com/youtube/v3/docs/channels/list
- Quota calculator: https://developers.google.com/youtube/v3/determine_quota_cost
- YouTube API Services Developer Policies: https://developers.google.com/youtube/terms/developer-policies
- YouTube Analytics API: https://developers.google.com/youtube/analytics

### Initial functionality

**Video discovery**
- Accept a keyword or phrase.
- Search for videos using `search.list` with `type=video`.
- Support API-provided ordering such as relevance, date, and view count. Clearly label the selected sort order; view-count ordering is not a measure of current growth or virality.
- Retrieve video details in batches with `videos.list`, including title, description where needed, channel ID/name, published date, duration, view count, like count when available, comment count when available, and video URL/ID.
- Display unavailable or hidden statistics as unavailable; do not infer or fabricate them.
- Support pagination only when the user requests another page, and account for each page's quota cost.

**Channel discovery**
- Search for channels using `search.list` with `type=channel`.
- Retrieve channel details using `channels.list`, including channel title, channel ID, custom URL/handle when returned, published date, public subscriber count when available, total public channel views, and public video count.
- Display hidden or unavailable subscriber counts as unavailable. YouTube may hide subscriber counts or return rounded values.
- Show channel statistics as an individual channel record. Do not combine statistics across unrelated channels or present a cross-channel aggregate.

### Proposed API routes

Add routes within the existing Express application, following its current route registration and validation conventions. These are proposed route names; inspect the existing implementation before choosing final file names or changing route conventions.

```text
GET /api/research/youtube/videos?q=<keyword>&sort=<relevance|date|viewCount>&pageToken=<optional>
GET /api/research/youtube/channels/search?q=<keyword>&pageToken=<optional>
GET /api/research/youtube/channels/:channelId
```

Keep all YouTube API calls server-side. Validate and limit query length, page size, sort values and channel IDs. Return a consistent application response shape and handle quota exhaustion, invalid keys, unavailable statistics, API errors and rate limits without exposing credentials or raw sensitive configuration.

### Suggested implementation boundaries

- A YouTube research service owns calls to the official API and maps API responses into stable application response objects.
- Research routes handle HTTP validation, authorization appropriate to the existing single-user application, and response codes.
- Reuse existing Prisma/PostgreSQL infrastructure only where persistence is needed and permitted by YouTube policy. Do not add a new database, queue, worker or paid service for basic search.
- Reuse existing frontend layout, navigation, API client and component conventions. Add a standalone **YouTube Research** page with separate **Video Discovery** and **Channel Discovery** views.
- Keep this module read-only. It must not publish, like, comment, subscribe, download or otherwise modify YouTube resources.

### Quota and cost controls

The documented default YouTube Data API allocation currently separates `search.list` and `videos.insert` into their own daily buckets (100 calls/day each) and provides 10,000 units/day combined for other methods. The current quota allocation shown in the Google Cloud Console is authoritative and may change.

- `search.list` has a separate search quota bucket; each additional page is another request.
- `videos.list` and `channels.list` are low-cost list methods under the general quota allocation.
- Batch video IDs into `videos.list` requests (up to the API's documented limit) instead of requesting each video individually.
- Avoid automatic repeated searches and unnecessary refreshes.
- Add basic server-side request limits and quota/error logging. Never retry quota-exhaustion errors in a tight loop.
- Cache only where permitted by the current YouTube API policies; apply expiry and refresh/delete rules to every stored API field.
- Monitor actual quota use in Google Cloud Console. Do not assume that the published default quota is permanently guaranteed.
- Do not request paid services, quota upgrades or infrastructure upgrades without the user's explicit approval.

### YouTube data policy requirements

The implementation must follow the current YouTube API Services Terms and Developer Policies. Recheck the official policy before release because it can change.

- Non-authorized public API data may be stored only temporarily and must be refreshed or deleted within 30 calendar days. Apply a maximum 30-day retention window to cached public research data, and refresh it or delete it before expiry.
- Do not store copies of YouTube audiovisual content through the Data API or use the research module to download competitor videos.
- Do not aggregate API data from unrelated channels. The policy permits only narrow aggregation for channels belonging to the same content owner as recognized by YouTube under applicable content licensing agreements, and that aggregation must only be viewable by that content owner.
- Do not calculate or display derived metrics from YouTube API data. In particular, do not calculate views-per-day, views-per-hour, growth rates, engagement rates, viral scores, rankings or composite scores using public API statistics. Sorting by an ordering value that the official API itself provides is different from calculating a new metric.
- Display returned statistics faithfully. Do not estimate hidden subscriber counts, likes, views or other unavailable values.
- Clearly distinguish YouTube-provided data from any independent MomentGrid information.
- Include the required YouTube attribution, Terms of Service and privacy-policy disclosures in the product UI as required by the current developer policies.

### Own-channel analytics — separate future scope

The YouTube Analytics API is not a source for competitor analytics. It requires OAuth authorization and provides reports for the authenticated channel owner (or an eligible content owner). For the current single-user MomentGrid setup, consider it later for the user's own connected YouTube channel only.

- Request only the minimum additional OAuth scope needed, such as `yt-analytics.readonly`, after reviewing the existing OAuth implementation.
- Keep Analytics API reports separate from public competitor research.
- Store and use authorized analytics data only for the consented purpose and while authorization remains active. Follow the policy's periodic authorization and data-deletion requirements.
- Do not expand OAuth scopes or change the existing publishing authorization flow without inspecting it and obtaining approval for the scope change.

### Explicitly out of scope for the initial basic release

- Historical tracking of public competitor views or subscriber counts.
- Competitor growth charts, views-per-day, velocity, engagement-rate or viral-potential calculations based on YouTube API data.
- Cross-channel leaderboards or aggregate competitor reports.
- AI-generated scores based on public YouTube API statistics.
- Third-party paid analytics integrations.
- Unofficial scraping or undocumented YouTube endpoints.
- Automatic acquisition or downloading of source videos.

These features must not be added later merely because they are technically possible. Reassess YouTube policy, data rights, and the user's requirements before considering any expansion.

### Initial acceptance criteria

- A user can search public videos by keyword and see returned titles, channels, publication dates and available public statistics.
- A user can search for channels and open an individual channel's public statistics.
- Results show unavailable/hidden statistics honestly.
- Search ordering is limited to documented API ordering options and is labelled accurately.
- API credentials remain server-side.
- Search pagination and request volume are controlled and quota errors are handled.
- Public API data has policy-compliant refresh/deletion handling and is not retained beyond the allowed period.
- No derived metrics, cross-channel aggregation, unauthorized downloads, publishing actions or paid dependencies are introduced.
- Existing YouTube publishing, OAuth, media processing and other application functionality remain unchanged.
- Tests cover request validation, API response mapping, missing statistics, quota/API errors and retention behavior where persistence is implemented.


---

## Instructions for the next ChatGPT conversation

Treat this document as the project context. Inspect the latest state of the MomentGrid GitHub repository and its instructions before implementing anything. Continue development without rebuilding completed features unnecessarily. Keep the £0 budget constraint, cloud-first architecture, permission-aware sourcing and mandatory human approval in place. Provide actionable steps, report what changed and what was actually tested, and ask me if a significant decision is unclear.

## GitHub Workspace module

The dedicated root `github-workspace/` module integrates with the existing
authenticated backend and the frontend `/github-workspace` route. GitHub
has its own sign-in, logout and server-side session. Any authorized
MomentGrid Google account can separately authorize a GitHub identity; no
Google-to-GitHub email mapping exists. A new MomentGrid browser session
requires independent GitHub sign-in to prevent inherited access on shared
browsers. Existing Google authentication, database, queues and media
processing are unchanged.

GitHub App user access tokens are short-lived and securely delivered using
the authorization-code flow with one-time state and PKCE. GitHub's App
installation permissions and signed-in user's repository permissions limit
all actions. Tokens stay server-side in memory; restarting the backend
requires signing in again. Account/organization installations and repository
selection are explicit. Git operations, file editing, diffs, commit history,
conflict resolution and cross-repository synchronization use independent
server-side working copies isolated by GitHub user ID. State and audit
events are stored in a protected, Git-ignored directory; persistent deployment
needs a private persistent disk and Git executable. The Usage & Limits page
displays live signed-in user API quota and manually verified billing figures
with estimated allowances; it does not assume actual Codespaces/Actions
consumption. No additional paid infrastructure is required for Codespaces
development. See `github-workspace/README.md` for setup, safety constraints
and unverified live integration steps.

## Studio implementation update (29 December 2026)

The Studio now has independent manual Clipping and Ranking workflows. See
[docs/studio.md](docs/studio.md) for current limits, migration and private R2 CORS setup.
Clipping supports multiple ranges, fixed intervals, bounded scene-scan jobs and
independent MP4/ZIP exports. Ranking supports independent rank and reveal order,
progressive ranking graphics and 1080×1920 rendering. AI-assisted viral scoring
and subject tracking remain later phases. Existing cloud-first architecture and
human publishing-approval requirement are unchanged.

## 13. Remaining-phase implementation update (29 December 2026)

This additive development update excludes production cloud deployment, TikTok and Instagram. Existing authentication, AI provider configuration, FreeLLMAPI, Studio export formats, YouTube publishing and GitHub Workspace remain in place. No paid provider is introduced and no automatic upload or API quota upgrade is permitted. Free-tier availability still depends on each provider's actual billing and quota configuration.

| Workstream | Implementation and boundary |
|---|---|
| YouTube discovery | Official video and channel search, individual statistics, manually requested next page, ephemeral results and shortlist. No competitor download, derived metrics or cross-channel rankings. |
| AI analysis | Studio moment job transcribes only an explicitly rights-confirmed private source range (up to 10 minutes), creates bounded source-relative speech candidates, and optionally ranks known candidate IDs via the approved free fallback chain after consent. Editorial suggestions are not viral predictions. |
| Clip suggestions and cropping | Candidate selection inserts ranges into the editable timeline; local OpenCV samples faces and proposes static vertical crop coordinates when confident. Continuous moving-subject tracking, silent-video semantic analysis and vision-based AI ranking are not implemented. |
| Compilation | Selected candidates can become a normal compilation or use existing Ranking Studio for ranking graphics, ordering and export. Human review remains required. |
| Media Library | Owner-scoped persisted source assets, generated narration and completed exports. Short-lived signed preview URLs are issued on demand; files are not copied to a new storage service. Cross-project asset reuse and standalone asset deletion are not implemented. |
| Processing | Durable Studio, research and publishing job listing, waiting Studio cancellation and bounded retry of unchanged failed Studio jobs when their original BullMQ data remains and no leftover outputs exist. Uploads and AI moment jobs are not silently retried. No active-job interruption or global cancellation. |
| Content Planner | Owner-scoped persistent ideas, weekly/30-day due-date filters, editable stages, source notes, scripts and transition into Studio. AI can draft a seven-day plan for operator review. Due dates are planning reminders, not a background autonomous scheduler. Existing approved YouTube scheduling remains supported. |
| Facts | Public Wikipedia reference lookup through the fixed official MediaWiki API (no arbitrary URL fetch), manually reviewed source evidence, AI script/shot-plan draft based only on operator supplied evidence, transfer into Planner and Studio's Piper narration. Independent multi-source factual verification and automatic visual generation are not implemented. |
| Approvals | Dedicated publishing draft overview links to the existing authenticated Publishing review, rights and audience/synthetic disclosure checks. Nothing in planning can bypass that approval. |
| Own-channel analytics | Verified connected-channel statistics using current YouTube authorization. Optional separate consent adds read-only Analytics permission for a 30-day daily report (raw official metrics); requires the same connected channel and a new refresh token, retains existing upload/read-only permissions. No stored analytics history. Enable the YouTube Analytics API in the Google Cloud project to use reports. |
| Strategy optimization | Explicit AI research task generates hypotheses from the creator's own qualitative observations, not automatically supplied YouTube statistics. No autonomous performance learning or scoring. |
| Settings | Links to existing persistent AI usage/routing/connection configuration and documents existing storage/processing limits. No paid fallback or new paid tooling; actual remaining external quotas are not guaranteed. |

### Development setup

Pull only after preserving your local changes (no force push). In a clean checkout:

```bash
git pull --rebase --autostash origin main
cd backend
npm ci
npx prisma migrate deploy
npx prisma generate
npm run dev
```

Restart the separate existing media worker with `npm run worker` in another backend terminal. Keep the existing private environment settings; the new `ContentPlan` migration is additive. The optional moment worker uses the existing Python requirements, local cached Whisper and OpenCV. No new credentials are required for source reference lookup. In the frontend run `npm ci && npm run dev` when dependencies need refreshing.

For own-channel reporting, enable YouTube Analytics API in the existing Google Cloud project, open Analytics, explicitly authorize the additional read-only scope and choose the same channel. Normal login and normal YouTube connection do not request the extra scope. Review Google OAuth test-user and verification requirements before using the expanded scope.

Public research and analytics results are not persisted nor sent automatically to AI. Consult the official [YouTube developer policies](https://developers.google.com/youtube/terms/developer-policies) and [Analytics reports documentation](https://developers.google.com/youtube/analytics/reference/reports/query). Always use permission-cleared footage and review source evidence and generated content manually.

### Verification boundaries

Automated tests cover bounded candidate generation and model response validation, channel request shapes and hidden values, workspace authentication/CSRF and ownership filters, plan validation, fixed-origin reference lookup and optional OAuth scope selection. Existing real FFmpeg tests can be run with `TEST_FFMPEG=1 npm run test:ffmpeg` and `TEST_FFMPEG=1 node --test tests/studio.test.js`. Live provider calls, media upload, OAuth callback, Analytics reporting, local Whisper/OpenCV on real source footage, live database migration, live Redis/R2, browser walkthrough and actual publishing require the operator's environment and were not exercised by this implementation. The pre-existing independent GitHub Workspace authentication regression is tracked separately.
