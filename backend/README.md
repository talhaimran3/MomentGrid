# MomentGrid Backend

Node.js + Express. Run `npm install`, then `npm run dev` from this directory.
`GET /api/health` is a process liveness check; it does not claim the database, Redis or external providers are connected.

Use .env.example as the configuration template. Prisma is pinned to the 6.x major for the initial schema format. Database tables/migrations will be designed in Phase 1. No service requires database/Redis credentials just to start the liveness endpoint.

Modules, queues, scheduled tasks and integrations are reserved directories for subsequent implementation. The separate media-worker/ folder holds optional Python dependencies and tools.

## Production deployment

Deploy this directory as a Node.js web service. Set Neon `DATABASE_URL`, managed `REDIS_URL` and private R2 settings via the service environment. Keep ingest and rendering jobs in a separate cloud worker. The optional local compose development configuration is not required. No production worker, authenticated media route, database migration, or provider connection is configured by the scaffold.
