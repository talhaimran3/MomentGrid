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


Command	                                 Purpose
npm run dev                         	Normal startup
npm run dev:ollama	                       Also starts your installed Ollama runtime
npm run dev -- --no-gateway	                  Starts without managing FreeLLMAPI

npm --prefix backend run freellmapi:start