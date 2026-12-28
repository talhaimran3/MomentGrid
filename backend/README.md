# MomentGrid Backend

Node.js + Express. Run `npm install`, then `npm run dev` from this directory.
`GET /api/health` is a process liveness check; it does not claim the database, Redis or external providers are connected.

Use .env.example as the configuration template. Prisma is pinned to the 6.x major for the initial schema format. Database tables/migrations will be designed in Phase 1. No service requires database/Redis credentials just to start the liveness endpoint.

Modules, queues, scheduled tasks and integrations are reserved directories for subsequent implementation. The separate media-worker/ folder holds optional Python dependencies and tools.
