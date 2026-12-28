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
| Trend research | Search trending videos using keywords and hashtags |
| Competitor analysis | Monitor competing channels and trending content |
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

| Video | Channel | Views | Published date | Age | Views/day | Category |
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
| Connections dashboard | Frontend and backend diagnostics | Implemented; private development mode only until authentication is implemented |
| BullMQ | Lazy queue producer | Implemented; no continuous worker active |
| Redis configuration | ioredis TCP/TLS | Implemented |
| Automated tests | Configuration and mocked diagnostics | 5/5 passed; no live Redis test |
| Authentication | JWT and Google OAuth | Pending implementation |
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
| 2 | P0 | YouTube trend and competitor research |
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

---

## Instructions for the next ChatGPT conversation

Treat this document as the project context. Inspect the latest state of the MomentGrid GitHub repository and its instructions before implementing anything. Continue development without rebuilding completed features unnecessarily. Keep the £0 budget constraint, cloud-first architecture, permission-aware sourcing and mandatory human approval in place. Provide actionable steps, report what changed and what was actually tested, and ask me if a significant decision is unclear.