# Architecture

Node.js orchestrates the application. React accesses only the Express API; credentials and direct platform integrations stay server-side.

```mermaid
flowchart TD
  UI[React + Vite] --> API[Node.js + Express]
  API --> DB[(PostgreSQL via Prisma)]
  API --> PROVIDERS[YouTube, optional vidIQ, AI providers]
  API --> QUEUES[BullMQ + Redis]
  CRON[Node-cron scheduler] --> QUEUES
  QUEUES --> WORKERS[Node worker processes]
  WORKERS --> MEDIA[Python media tools and FFmpeg]
  WORKERS --> STORAGE[Local SSD media storage]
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
- media-worker: Python scene detection, transcription, duplicate checks, FFmpeg orchestration and optional CUDA.
- storage: private local media workspace; originals, extracts, projects, exports; never expose unchecked file paths.

## Content flows

1. Trend discovery: public metadata from authorized APIs -> strategy recommendations -> review.
2. Long to short: authorized source -> scene/speech analysis -> ranked timestamp candidates -> clip review/export.
3. Short to long: approved sources -> duplicate checking -> arrange clips -> rendered compilation.
4. Facts: cited research -> verified script -> original/authorized visuals and narration -> review.
5. Publishing: exact final asset, destination, metadata and schedule approved by the user -> publish job -> verified platform receipt.

Use distinct channel configurations for ranking/fails, facts and clipping; allow multiple channels without hardcoding the names. Keep actual YouTube categories separate from custom internal content labels. Never treat public competitor data as private engagement/retention analytics.

This document describes the target architecture, not completed functionality.
