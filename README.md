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

## Optional infrastructure

Copy backend/.env.example to backend/.env (never commit real credentials).
Use PostgreSQL and Redis locally, or start the optional containers using `docker compose up -d` from the repository root. Set DATABASE_URL and REDIS_URL before configuring Prisma or background jobs.

Install FFmpeg separately. The Python toolchain is optional for the initial health check; see backend/media-worker/README.md.

## Implementation status

This is the initial full-stack scaffold, not a functional clipping platform. Only health-check and frontend connectivity scaffolding are provided. Database migrations, queue execution, provider integrations, authentication, editing, scheduling, and publishing still need implementation and testing.

Read docs/architecture.md for module boundaries and docs/roadmap.md for the planned sequence.
