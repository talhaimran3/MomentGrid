# MomentGrid GitHub Workspace

A private, single-operator Git workspace using the existing React/Vite frontend
and authenticated Express backend. The module runs real Git in independent
server-side working copies; it never runs code from the opened repositories.

## Setup (no new paid services)

1. In [GitHub App settings](https://github.com/settings/apps/new), register a
   GitHub App. Set its homepage to your MomentGrid URL. Disable webhooks and
   leave user authorization at installation disabled. A callback URL is not
   required: this integration uses **installation authentication**, not GitHub
   user OAuth.
2. Give it repository **Metadata: read** (GitHub adds this automatically) and
   **Contents: read and write**. Do not grant Administration, Actions, billing,
   organization-wide or other permissions. Leave other permissions off.
3. If you need installation on two different account owners, select
   "Any account" for app installation visibility. This permits other accounts
   to install the app but MomentGrid only accepts the explicitly configured
   account logins. Otherwise keep the App private.
4. Generate a private key in the app's settings and download it privately.
   Store the App ID and slug (the part after github.com/apps/) and base64-encode
   the PEM locally; never paste the key or encoded key into chat or GitHub.
   In Codespaces, use a private secret or the ignored backend/.env:

   ```dotenv
   GITHUB_WORKSPACE_EMAIL=your-already-authorized-google-email
   GITHUB_WORKSPACE_ACCOUNTS=talhaimran3,talhatlh3
   GITHUB_APP_ID=your-app-id
   GITHUB_APP_SLUG=your-app-slug
   GITHUB_APP_PRIVATE_KEY_BASE64=your-private-base64-value
   # Optional local Git commit identity.
   GITHUB_WORKSPACE_GIT_NAME=Your Name
   GITHUB_WORKSPACE_GIT_EMAIL=your-verified-or-noreply-email
   ```

   Example for Linux, with your own downloaded PEM path:
   `base64 -w0 /private/path/to/app-private-key.pem`.
   Treat the output as a secret, never check it into source control. Use
   exactly one account from the existing Google access allowlist as the
   GitHub Workspace operator; other MomentGrid users cannot use this API.
5. Install the app on each approved GitHub account/organization through
   the app installation page. Select **Only select repositories**, explicitly
   choosing the repositories you own or are authorized to manage. For
   organization repos an organization owner may need to approve installation.
   Do this for both MomentGrid repositories if you want to synchronize them.
6. In Codespaces, use the existing Vite /api proxy and a same-origin session:
   set `VITE_API_BASE_URL=` in frontend/.env and restart Vite if necessary.
   Keep `FRONTEND_ORIGIN` and the Google callback set to the frontend's HTTPS
   origin. For a separate deployed frontend and API, the existing credentialed
   CORS and session cookie configuration must work; a same-origin reverse proxy
   is preferred.
7. Start the existing backend and frontend (separate terminals):

   ```bash
   cd backend && npm ci && npm run dev
   ```

   ```bash
   cd frontend && npm ci && npm run dev
   ```

8. Sign in with the configured operator email, open **GitHub Workspace**,
   discover repositories, select each one explicitly, then clone and open it.
   Check Usage & Limits before pushing. No automatic push, deployment, billing
   changes or infrastructure provisioning is performed.

## Implementation and safeguards

- UI route: `/github-workspace`; backend route: authenticated JSON POST
  `/api/github/workspace`. It enforces the existing session, exact operator
  email, configured frontend Origin, and one operation at a time.
- GitHub App JWT signing and installation tokens stay server-side.
  Discovery uses metadata scope; file/branch reads use repository-scoped
  Contents read, pushes request Contents write. The app installation and
  repository authorization are rechecked for each operation. Tokens are not
  saved in a Git config file, state file, URL or browser.
- `backend/storage/github-workspace/` (ignored by Git) contains private
  owner-scoped state, audit events and per-installation/repository clones.
  Optionally set an absolute `GITHUB_WORKSPACE_DIR` on a private persistent
  volume. Keep it inaccessible to untrusted local users. On ephemeral hosting
  the working copy can be lost on restart/redeploy; push reviewed commits or
  back up the disk as appropriate. Use a single backend process, not multiple
  replicas sharing the same directory. The backend deployment must include
  the root github-workspace directory and a Git executable; no new database
  migration or package dependency is required.
- File edits are real working-tree edits. Stale saves are rejected; ignored
  files, symlinks, Git metadata, arbitrary filesystem paths, and binary files
  are not editable. Files up to 500 KB and up to 10,000 paths are shown.
  Git only tracks files, so folders are created when adding a file.
- Git commands use an argument array, a controlled environment, no shell,
  disabled hooks, no automatic submodule recursion, no arbitrary commands,
  and two-minute timeouts. The UI requires confirmation for pull, push,
  branch rename/delete, merge/rebase, abort, file rename/delete and sync.
- Pull is fast-forward only. Push is never forced. Merge and rebase require
  a clean working tree; conflicts remain available for review and staging.
  GitHub rules and branch protection still apply. Pushes affecting workflow
  files may be rejected with the minimal App permissions; do not broaden
  them unless required and explicitly approved.
- Cross-repository synchronization fetches a selected source branch into
  the target's isolated working copy. It reports the merge base, ahead/behind
  counts and changed files; merge or rebase is local until an explicit push.
  Unrelated histories are not automatically merged. Rebase rewrites local
  commits and may prevent a normal push to a branch with published history.
- A normal push can trigger existing GitHub Actions and consume account
  allowance. The workspace cannot enforce account-level billing caps.
- Disconnect disables an installation locally, preserving files; uninstall
  it in GitHub to revoke the App's access. Removing repository selection
  does not delete the clone or remote. If a repository's remote URL changes,
  an operator must review the existing working copy before reopening it.

## Usage information

The GitHub App installation API limits are fetched live. The account's actual
Codespaces, Actions, Copilot and billing data are not available through this
minimal-permission installation. Enter verified usage, plan, machine cores
and reset date from the linked billing dashboard. Remaining allowances and
machine hours are **estimates**, not a spending limit. Unknown values are
displayed as unavailable, not zero. Reference:
[GitHub included product usage](https://docs.github.com/en/billing/reference/product-usage-included).

## Verification

```bash
npm --prefix github-workspace test
npm --prefix backend test
npm --prefix frontend run build
```

Tests use temporary real Git repositories, mocked GitHub API responses, and
an in-process authentication handler. No real credentials are necessary.
Live App installation, GitHub remote access, Codespaces billing data and
browser-based end-to-end testing require a correctly configured running
MomentGrid instance. The initial editor is a text editor (no syntax highlighting
or binary editing), not a full IDE; stash, arbitrary terminals, remote branch
deletion and force pushes are intentionally not available.

Official documentation:
- [Register a GitHub App](https://docs.github.com/en/apps/creating-github-apps/registering-a-github-app/registering-a-github-app)
- [Generate an installation token](https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/generating-an-installation-access-token-for-a-github-app)
- [GitHub App installation authentication](https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/authenticating-as-a-github-app-installation)
