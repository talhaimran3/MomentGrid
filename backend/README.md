cd /workspaces/codespaces-blank/MomentGrid

For one-terminal local/Codespaces development, see the [workspace startup instructions](../README.md) (`npm run dev` from the repository root).

# Select the GitHub account with push access
gh auth switch --hostname github.com --user talhatlh3

# Configure Git to use GitHub CLI authentication
gh auth setup-git

# Check current branch
git switch main

# Get latest remote changes
git pull --ff-only origin main

# Review your changes
git status
git diff

# Stage and commit changes
git add .
git commit -m "Describe your changes"
git push origin main

# Push to GitHub

git push origin main


unset GITHUB_TOKEN
unset GH_TOKEN
---------------------------------------------
gh auth switch --hostname github.com --user talhatlh3
gh auth setup-git
git switch main
git pull --ff-only origin main

---------------------------------------------------------------------------------------------------

cd /workspaces/codespaces-blank/fictional-space-robot

git pull --ff-only origin main 

git pull --ff-only origin main3
git pull --rebase origin mobile-app
git pull --rebase origin main


git pull --rebase origin main3

node --input-type=module -e '
import { sendEmail } from "./src/services/emailService.js";

await sendEmail({
  to: "talhaimran.cce@gmail.com",
  subject: "Plannr SMTP Test",
  html: "<h2>Email service working</h2><p>Test notification.</p>"
});
' 

Use .env.example as the configuration template. Prisma is pinned to the 6.x major for the initial schema format. Database tables/migrations will be designed in Phase 1. No service requires database/Redis credentials just to start the liveness endpoint.

The media queue and manually started diagnostic worker are implemented. Real media processors and scheduled tasks remain pending. The separate media-worker/ folder holds optional Python dependencies and tools.

## Production deployment

Deploy this directory as a Node.js web service. Set Neon `DATABASE_URL`, managed `REDIS_URL` and private R2 settings via the service environment. Keep ingest and rendering jobs in a separate cloud worker. The optional local compose development configuration is not required. The diagnostic worker is not started by the web service. See src/queues/README.md for submission, status and local Redis testing. Real media processing and production worker deployment remain pending.

### Secure AI provider configuration from Connections

Environment-only AI setup still works without enabling the managed configuration feature. To use the Connections UI for Gemini, Groq, OpenRouter, Agnes, Requesty, NVIDIA or FreeLLMAPI keys, first apply the included Prisma migration to the existing PostgreSQL database and generate the updated Prisma client.

```bash
npx prisma migrate deploy
npx prisma generate
```

Set these environment variables on **both the API and every publishing/media worker**, using the same database and the same newly generated key:

```dotenv
AI_PROVIDER_CONFIG_ENABLED=true
AI_PROVIDER_CONFIG_KEY=<private base64-encoded 32-byte key>
```

Generate the key privately with `openssl rand -base64 32`. Preserve it in your private environment/secret manager; never commit it or send it to the frontend. Keep it backed up securely; existing ciphertext cannot be recovered with a different key. Restart the API and workers after enabling this feature. No paid services or new database are required. A configured managed-mode instance fails closed if the database or master key is unavailable, rather than falling back to an old confirmed credential.

Open **Connections → AI providers → Google Gemini**. Existing `GEMINI_API_KEY` environment credentials are detected without copying or revealing them. Alternatively, enter a replacement credential; it is encrypted with AES-256-GCM before PostgreSQL storage. The UI never receives key material. Check the provider's actual billing, quota and routing settings, then explicitly confirm free access for the current UTC day. Confirmation expires daily, is bound to the effective key, and is invalidated by replacement, disable, or switching credential source. Use **Load models** then select an eligible text model to run the bounded synthetic diagnostic. No inference runs during setup or refresh.

Disable removes UI-stored ciphertext and prevents fallback to an environment credential, but does not change or revoke the original environment key. Explicitly choose **Use environment key** to re-enable that source and confirm again. FreeLLMAPI retains its existing localhost-only URL and explicit qualified model allowlist; Ollama stays environment/local-only, and direct OpenAI remains disabled. Model eligibility and the free-only adapter policies remain unchanged. The API and worker read current managed configuration per AI operation so publishing retains the same safeguards.

Do not downgrade to environment-only mode on one service while others use managed mode; that would bypass managed credential and confirmation state on that service. The UI stores operator confirmations, not independent provider billing verification.

### Run the optional FreeLLMAPI gateway (local development)

FreeLLMAPI is a separate self-hosted service, not an API key alone. It is for private personal testing; check each upstream provider's free tier and usage terms before enabling it. No premium subscription, new cloud service or paid fallback is required by this integration.

On the same host as the MomentGrid backend and worker, install Docker and Docker Compose (with `up --wait` support). In the backend directory:

```bash
npm run freellmapi:setup  # once: creates an ignored, private .env.freellmapi
npm run freellmapi:start  # starts the pinned official release on 127.0.0.1:3001
npm run freellmapi:status
npm run freellmapi:logs   # local only; contains the first-run setup code if needed
```

The Compose project has its own persistent SQLite volume and private encryption key. It is not given MomentGrid's DB, Redis, R2 or provider secrets. Back up the volume and `.env.freellmapi` together; never commit the key or rerun setup to replace a lost key for an existing volume. Stop with `npm run freellmapi:stop` (data is preserved). There is no automatic image update or Docker socket mount; upstream may still refresh its free model catalogue. Normal dev/start and worker commands remain unchanged.

1. Open `http://127.0.0.1:3001` on the backend host, or use a **private** Codespaces port forward. Never make port 3001 public. Create the first dashboard account using the setup code in the local gateway logs if requested.
2. In FreeLLMAPI **Keys**, add only verified free upstream accounts (e.g. Google Gemini or Groq), with no billing, paid credits or auto-top-ups. Do not add paid, custom or unapproved providers. In **Settings → General**, enable **List models per provider** and **Only list models that can run now**. Check the guardrail **maximum fallback attempts** is 1; the Compose default is 1 but dashboard settings can override it. Disable any paid routing and keep response caching and compression off. Never select `auto` or `fusion` in MomentGrid.
3. Copy the gateway's unified `freellmapi-…` key privately from its Keys page. This is distinct from the upstream Google or Groq keys. Configure the following in `backend/.env`:

```dotenv
FREELLMAPI_BASE_URL=http://127.0.0.1:3001
# Example exact model handles; retain only ones actually on a verified free account
FREELLMAPI_ALLOWED_MODELS=google:gemma-4-26b-a4b-it,groq:openai/gpt-oss-20b
```

With encrypted AI configuration enabled, save the unified key in **Connections → FreeLLMAPI** and explicitly confirm free-only routing for today (UTC). Otherwise put the key in `FREELLMAPI_API_KEY` in the private backend `.env`, set `FREELLMAPI_FREE_ONLY_CONFIRMED=true` and set `FREELLMAPI_FREE_ONLY_CONFIRMED_ON` to today's UTC date after checking the accounts. Do not change or bypass any stored configuration on a managed installation.

Restart MomentGrid's backend and worker after editing `.env`. Run `npm run freellmapi:check` to list only ready, allowed provider-qualified text IDs using the effective credentials, without submitting any inference. If no models are returned, check the real gateway catalogue, upstream keys and free quotas; do not add unknown routes just to pass the check. Refresh Connections, load eligible models, and explicitly test one permitted model. The adapter sends provider-qualified IDs, which upstream documents as not failing over to another provider. FreeLLMAPI's free catalogue may lag current releases; readiness and operator confirmations are not independent billing verification.

A separate remote backend or worker cannot reach a Codespace/desktop gateway through localhost; each host needs a private local gateway and matching configuration. If Docker is unavailable, follow the upstream local installation instructions instead: https://github.com/tashfeenahmed/freellmapi/blob/v0.16.91/docs/en/install/01-install.md. The qualified API behavior is documented at https://github.com/tashfeenahmed/freellmapi/blob/v0.16.91/docs/en/api/01-rest-api.md.

### Run Ollama alongside the Node.js web service

Ollama inference is local: Node.js supervises the native runtime; installing an npm client alone does not install model weights or provide CPU/GPU capacity. The host must have the Ollama executable and enough free RAM/disk for an installed model.

1. Install Ollama on the backend host using the official Linux installation instructions: https://docs.ollama.com/linux
2. Start a temporary local daemon with cloud features disabled and explicitly install a model you choose (for example a small compatible text model):

```bash
OLLAMA_NO_CLOUD=1 OLLAMA_HOST=127.0.0.1:11434 ollama serve
# In a separate terminal:
OLLAMA_HOST=127.0.0.1:11434 ollama pull qwen2.5:0.5b
OLLAMA_HOST=127.0.0.1:11434 ollama list
```

3. Stop that temporary daemon before starting the Node-managed service. In the backend directory run:

```bash
npm run start:ollama
```

Use `npm run start:ollama` as the web-service start command if the runtime and model files are available on that host. The launcher starts `ollama serve`, waits for the private version endpoint, then starts the existing Express server with local-only Ollama enabled. It supervises both processes and shuts them down together. Cloud features are disabled, model loading is restricted to one resident model and one parallel request, and the daemon unloads the model after use. It never downloads models, uses a shell, exposes the daemon publicly or sends provider credentials to it. Normal `npm start` and `npm run dev` are unchanged.

Optional environment settings: `OLLAMA_BINARY` (path to installed executable), `OLLAMA_MANAGED_PORT` (default 11434), and `OLLAMA_MODELS` (persistent model directory shared with the manual pull). Use the same port and model directory when manually installing models. Do not expose or forward the Ollama port on a hosting platform. Only expose the authenticated MomentGrid web service.

Separate worker on the same host: use the existing `OLLAMA_BASE_URL=http://127.0.0.1:11434` and `OLLAMA_LOCAL_ONLY=true` environment settings, then run `npm run worker`. A separate worker host needs Ollama and the same installed model on that host; launch it with `npm run worker:ollama`. Do not launch two managed daemons on the same port. A hosted web service cannot access Ollama on your desktop through localhost.

In Connections → AI providers → Ollama, refresh configuration, load installed text models and explicitly run a diagnostic. The existing free-only filters reject cloud and remote variants. Publishing uses the same adapter. The model must fit the host: small free web-service instances may not have sufficient RAM or disk, and ephemeral hosting may require manually reinstalling weights after redeployment. No paid API, subscription, or infrastructure upgrade is enabled by the launcher.

### Research and free-only AI routing

Apply the additive database migration in the backend (using your existing Neon connection):
```bash
npx prisma migrate deploy
npx prisma generate
```
Restart both the API and BullMQ media worker. No new paid service is required.

In **AI Models → Usage & fallback**, load models from a configured provider, choose your preferred primary and up to four alternatives, order the chain and save. The existing daily free-tier confirmations, live model allowlists, gateway checks and local Ollama restrictions apply to every attempt. No automatic paid fallback. Diagnostic tests stay on the selected model. Publishing can use the chain only after explicitly approving sharing the transcript and notes with the displayed alternatives. Existing upload approval is unchanged.

Usage is recorded for Research, Publishing analysis and diagnostics with PostgreSQL configured. The page shows UTC-day totals of provider-reported tokens, attempts and failures by provider/model. Missing token totals are unknown, not zero. OpenRouter free-request counters (before a request) and Groq token-per-minute headers (at response time) are shown as timestamped snapshots when returned; they are not interchangeable with the daily ledger. Set optional provider or per-model daily tracked-token thresholds to skip exhausted entries; these are local thresholds based on recorded totals, not live external account balances or guaranteed hard caps. A request can cross a threshold, and usage outside MomentGrid or unreported usage is not visible. All providers may still enforce independent quotas. The app stops after the approved chain is exhausted. No keys, prompt text, responses or upstream error payloads enter the usage ledger.

In **Research**, use the existing server-side YouTube Data API key (YOUTUBE_API_KEY) or connect YouTube with read-only access, then search a keyword or hashtag. Each explicit search retrieves one page of up to 25 videos and a batched statistics lookup. The page displays source counts and upload dates; the optional duration filter is not a verified Shorts category. The shortlist is page-session-only. AI Strategy uses your own topic and observations, not competitor video files or raw YouTube API metrics. It queues one approved task and shows model switches and suggestions for review. No automatic scraping, downloading, uploads or publishing.
