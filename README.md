# MomentGrid

A multi-channel content research, video production and human approval platform.

## Workspace

| Directory | Responsibility |
| --- | --- |
| backend/ | Express API, Prisma, data providers, queues, scheduling, publishing and media-worker orchestration |
| frontend/ | React/Vite dashboard and approval studio |

The default working branch is `main`. Keep frontend and backend dependencies separate.

## First run (Node.js 24 recommended)

Open two terminals:

```sh
cd backend
npm install
npm run dev
```

```sh
cd frontend
npm install
npm run dev
```

The backend health endpoint is at http://localhost:5000/api/health. The frontend is at http://localhost:5173 and proxies local API requests to port 5000.

## Cloud-first infrastructure

Production uses Neon PostgreSQL, managed Redis, private Cloudflare R2 object storage, a Node.js web service, and a separate cloud media worker. No personal PC, local GPU, or permanent local disk is required. The responsive frontend will be accessible from any browser after authentication.

Copy backend/.env.example to backend/.env for development, or set the environment variables in the web service/worker dashboard. Never commit credentials. The optional compose.yaml is only for isolated local development, not the production architecture.

See [Cloud deployment](docs/cloud-deployment.md), [storage design](docs/storage.md), and backend/media-worker/README.md. Cloud infrastructure has not yet been provisioned.

## Implementation status

This is the initial full-stack scaffold, not a functional clipping platform. A health-check endpoint, frontend connectivity scaffold, and a server-side R2 signed-URL adapter are provided. The adapter is not connected to authenticated routes yet. Database migrations, queue execution, provider integrations, authentication, editing, scheduling, and publishing still need implementation and testing.

Read docs/architecture.md for module boundaries and docs/roadmap.md for the planned sequence.
