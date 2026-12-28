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

Modules, queues, scheduled tasks and integrations are reserved directories for subsequent implementation. The separate media-worker/ folder holds optional Python dependencies and tools.

## Production deployment

Deploy this directory as a Node.js web service. Set Neon `DATABASE_URL`, managed `REDIS_URL` and private R2 settings via the service environment. Keep ingest and rendering jobs in a separate cloud worker. The optional local compose development configuration is not required. No production worker, authenticated media route, database migration, or provider connection is configured by the scaffold.
