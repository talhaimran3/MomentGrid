# Cloud deployment plan

Production components (not provisioned by this commit):

| Component | Initial target |
| --- | --- |
| Frontend | Static React/Vite hosting, Netlify or equivalent |
| API | Node.js / Express web service, Render or equivalent |
| Database | Neon PostgreSQL using Prisma |
| Queue | BullMQ + ioredis + Upstash Redis (free plan for testing) |
| Durable media | Private Cloudflare R2 Standard bucket, S3 API |
| Media worker | Separate cloud CPU background service with Python and FFmpeg |
| AI | Configured cloud providers, optional local providers later |

## Frontend
- Build from frontend/ using npm install and npm run build; publish dist/.
- Set VITE_API_BASE_URL to the deployed API origin (without /api).
- Configure FRONTEND_ORIGIN on the API to the exact frontend origin.
- Login and responsive application workflows still need implementation.

## API
- Install from backend/ with npm install. Start with npm start.
- Use PORT supplied by the hosting provider; GET /api/health is only process liveness.
- Set Neon DATABASE_URL, Upstash TCP/TLS REDIS_URL (not REST credentials), R2 bucket credentials, and applicable provider keys in the hosting dashboard.
- Create database migrations after reviewing the business schema. Run production migrations with the appropriate authorized connection; never commit connection strings.
- The queue producer is lazy; the API does not start a queue worker automatically. The Connections page reports Redis connectivity and the diagnostic worker's recent heartbeat and last FFmpeg render diagnostic result.
- Do not enable paid upgrades or run continuous workers without first reviewing the free-plan command allowance and actual usage.

## Separate worker
- Prepare a background worker image/runtime with Node.js, Python, FFmpeg and media-worker dependencies.
- Configure access to managed Redis, Neon metadata and private media storage using restricted credentials.
- The opt-in diagnostic worker entry point is available via npm run worker. It handles diagnostic jobs only. Install FFmpeg and FFprobe with libx264 on the worker and explicitly submit a synthetic render test via npm run queue:render-test. Implement real media processors, durable job state, timeouts, resource limits and temporary-file cleanup before hosting it.
- Do not start long-running jobs in the Express HTTP request path or require the browser to remain open.
- Start with cloud CPU; benchmark before selecting cloud GPU resources. Local PC execution is optional future work.

## Security and operations
- Authenticate each user, authorize channel/project access, and require explicit final approval before publishing.
- Keep secrets in backend/worker environment variables only.
- Use signed URLs, purpose-scoped object keys, upload size and duration validation, and private bucket policies.
- Add server-side budget limits, quota monitoring, error recovery and retention controls before enabling autonomous jobs.
