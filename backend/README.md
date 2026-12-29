cd /workspaces/codespaces-blank/MomentGrid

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
