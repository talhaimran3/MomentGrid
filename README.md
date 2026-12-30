# MomentGrid

## Run the development workspace in one terminal

From the repository root in your Codespace (or a configured Linux development host):

```bash
npm --prefix backend ci
npm --prefix frontend ci
npm --prefix backend run prisma:generate
```

Configure `backend/.env` using the existing backend setup instructions. Apply any pending Prisma migrations explicitly before starting; the launcher does not change your database schema. If you already set up the private FreeLLMAPI Docker gateway, keep its existing `backend/.env.freellmapi` and volume.

Stop any separately running MomentGrid backend, frontend or worker before switching to the combined command:

```bash
npm run dev
```

- Starts your configured private FreeLLMAPI Compose gateway (if its normal localhost:3001 URL and existing setup file are present), then waits for its HTTP health endpoint. An already running gateway is reused. No keys are generated, AI prompts sent, or billing settings changed.
- Starts the existing watched Express backend, verifies `/api/health`, launches the BullMQ media worker and runs Vite on port 5173. The backend uses `PORT` (default 5000). Logs are labelled by service; the backend HTTP check is not a database or worker diagnostic.
- Uses the existing Neon, Upstash Redis and R2 connections. Does not launch duplicate local database or Redis containers.
- `Ctrl+C` stops the processes this command launched, allowing up to 30 seconds for graceful shutdown before stopping remaining child processes. A gateway started by the launcher is stopped without deleting its data; a previously running gateway is left alone. Avoid stopping during a render or upload.
- If an optional Docker gateway fails, fix Docker/Compose or run `npm run dev -- --no-gateway` to start the core services without managing FreeLLMAPI. Missing gateway setup is explained in the terminal and is not created automatically.
- Optional installed local Ollama: `npm run dev:ollama` starts one private, cloud-disabled Ollama daemon shared by the API and worker. It does not download models or start a GPU worker. Use normal `npm run dev` if you don't want the launcher to manage Ollama.

Open the existing private Codespaces frontend port 5173. Keep the gateway and Ollama ports private. Refresh **Connections** to verify provider access and media-worker heartbeat; worker readiness is reported by its own logs.

The individual commands in [backend/README.md](backend/README.md) and [frontend/README.md](frontend/README.md) remain available. Production hosting still uses separately managed services; this command is for development.
