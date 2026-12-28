# Architecture

MomentGrid is a cloud-first responsive web application accessible through authenticated desktop and mobile browsers. Node.js orchestrates the application. React accesses the Express API for controls and uses authorized signed object URLs for direct media transfer. Credentials stay server-side. No personal computer or local GPU is required.

```mermaid
flowchart TD
  UI[Desktop or mobile browser: React + Vite] --> API[Cloud Node.js + Express web service]
  API --> DB[(Neon PostgreSQL via Prisma)]
  API --> PROVIDERS[YouTube, optional vidIQ, AI providers]
  API --> QUEUES[BullMQ queue producer]
  QUEUES --> REDIS[Persistent TCP/TLS via ioredis]
  REDIS --> UPSTASH[(Upstash Redis)]
  CRON[Node-cron scheduler] --> QUEUES
  UPSTASH --> WORKERS[Separate cloud worker processes]
  WORKERS --> MEDIA[Python media tools and FFmpeg]
  WORKERS --> STORAGE[Private Cloudflare R2 object storage]
  API --> STORAGE
  UI -->|Authorized signed URLs| STORAGE
  API --> APPROVAL[Human approval]
  APPROVAL --> PUBLISH[Official publishing APIs]
```

## Backend boundaries

- config: environment validation, Prisma and Redis setup.
- middleware: authentication, permissions, validation, error handling.
- modules: feature-specific routes, controllers, services and database access.
- integrations: external providers and AI adapters.
- queues: queue definitions, enqueue operations, progress tracking, and retry policy.
- workers: separate BullMQ consumers; CPU/GPU-intensive operations must not run in the web request path.
- scheduler: node-cron tasks enqueue work; avoid duplicate scheduling across multiple replicas.
- media-worker: Python scene detection, transcription, duplicate checks, FFmpeg orchestration and optional on-demand cloud CUDA; no dependency on a home GPU.
- storage: private R2 bucket with server-side signed URLs for durable originals, extracts, projects and exports; worker scratch disk is ephemeral. Add local storage as an optional adapter later. Never expose unchecked keys or storage credentials.

## Content flows

1. Trend discovery: public metadata from authorized APIs -> strategy recommendations -> review.
2. Long to short: authorized source -> scene/speech analysis -> ranked timestamp candidates -> clip review/export.
3. Short to long: approved sources -> duplicate checking -> arrange clips -> rendered compilation.
4. Facts: cited research -> verified script -> original/authorized visuals and narration -> review.
5. Publishing: exact final asset, destination, metadata and schedule approved by the user -> publish job -> verified platform receipt.

Use distinct channel configurations for ranking/fails, facts and clipping; allow multiple channels without hardcoding the names. Keep actual YouTube categories separate from custom internal content labels. Never treat public competitor data as private engagement/retention analytics.

The Redis connection configuration and lazy BullMQ queue producer are implemented. Workers and the complete media-processing workflow remain planned.
