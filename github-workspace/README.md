# MomentGrid GitHub Workspace

GitHub Workspace is inside MomentGrid, but GitHub has its own sign-in/sign-out.
Any account already authorized to open MomentGrid can independently authorize
its GitHub account. A Google email never determines GitHub identity or access.

## Setup (no new paid services)

1. Open your existing [GitHub App settings](https://github.com/settings/apps)
   or [register a GitHub App](https://github.com/settings/apps/new).
   Set the homepage to your MomentGrid URL.
2. Configure these permissions:
   - Repository permissions: **Metadata: read** (automatic) and
     **Contents: read and write**.
   - Account permissions: **Plan: read-only** (required for personal
     Codespaces billing usage summaries).
   Do not grant Administration, Actions, or broader organization-level
   permissions. Leave webhooks disabled unless needed for another feature.
   Leave "Request user authorization (OAuth) during installation" disabled
   because MomentGrid separately initiates authorization; leave expiring
   user authorization tokens enabled.
3. Add a **Callback URL** matching the browser-facing backend callback. For
   Codespaces with Vite's existing /api proxy, use your frontend HTTPS
   origin followed by `/api/github/auth/callback`. For the previously
   configured Codespace this is:

   ```text
   https://super-guide-975rq9j47wgw3xgv5-5173.app.github.dev/api/github/auth/callback
   ```

   Use the actual currently running Codespace hostname if it has changed.
   If you register the app for multiple account owners, choose "Any account"
   as the installation visibility. This does not grant access to their
   repositories without their authorization and installation selection.
4. From the GitHub App's settings copy the **Client ID** (not App ID), slug,
   and generate a Client secret. Put them only in the ignored backend/.env
   or backend secret settings:

   ```dotenv
   GITHUB_APP_CLIENT_ID=your-app-client-id
   GITHUB_APP_CLIENT_SECRET=your-app-client-secret
   GITHUB_APP_SLUG=your-app-slug
   # Optional; defaults to FRONTEND_ORIGIN + /api/github/auth/callback.
   # GITHUB_APP_REDIRECT_URI=https://your-frontend.example/api/github/auth/callback
   ```

   No `GITHUB_WORKSPACE_EMAIL` or account-login allowlist is required.
   The App ID, RSA private key and previous global Git commit author settings
   are no longer used by this module. Do not share the client secret in chat.
5. Install the app through its installation page on each authorized GitHub
   account or organization. Choose **Only select repositories** and explicitly
   select the repositories to manage. An organization owner may need to
   approve installation. Sign-in alone does not install the App.
6. In Codespaces set `VITE_API_BASE_URL=` in frontend/.env so API requests
   go through the Vite proxy on the frontend HTTPS hostname. Keep
   `FRONTEND_ORIGIN` and your existing Google OAuth callback configured
   for that same hostname. GitHub's separate callback URL must use the
   host handling the initial GitHub login request: the state and session
   cookies are host-only. If you intentionally use a separate API origin,
   set `GITHUB_APP_REDIRECT_URI` to that origin's callback and ensure your
   existing credentialed CORS and session-cookie setup works.
7. Restart the existing backend and frontend (separate terminals):

   ```bash
   cd backend && npm ci && npm run dev
   ```

   ```bash
   cd frontend && npm ci && npm run dev
   ```

8. Sign into MomentGrid, open **GitHub Workspace**, click **Continue with
   GitHub**, select your GitHub account and authorize the App. The header
   shows the signed-in GitHub username. Discover/select repositories and
   clone them as before. Sign out of GitHub to switch GitHub accounts; this
   leaves the MomentGrid/YouTube session unchanged.

## Authentication and permissions

- All GitHub endpoints still require a valid outer MomentGrid session. The
  GitHub session uses its own opaque, HttpOnly, SameSite=Lax cookie scoped
  to /api/github (Secure on HTTPS), and server-side in-memory user credentials.
  The OAuth callback validates one-time state and PKCE. GitHub credentials
  are never returned to React.
- GitHub user access tokens expire and refresh automatically when needed.
  The local GitHub session lasts up to 12 hours and expires on backend
  restart. Tokens are retained only in memory, not in Git, browser storage,
  logs or database. GitHub sign-out immediately deletes the local session
  and attempts to revoke the current access token at GitHub.
- The outer MomentGrid session is only a browser access boundary. A new
  MomentGrid login in the same browser cannot inherit the previous GitHub
  session; it must sign into GitHub independently. There is no email match
  or Google-to-GitHub account mapping.
- Discovery uses `/user/installations` and
  `/user/installations/{id}/repositories` with the signed-in user's
  GitHub App user access token. The App installation and the user's
  repository access are both required. Every Git operation rechecks the
  selected repository and permissions. A write-capable App cannot give a
  read-only user write access. Git remote commands also use the user's
  token, not a more privileged installation token.
- Git identity and working copies are isolated by immutable GitHub user ID,
  not Google email. Local commits use that GitHub username and GitHub
  noreply email format. Audit events record the GitHub user ID.
- A stale browser tab is prevented from running workspace operations under
  a newly signed-in GitHub identity.

## Implementation and safeguards

- UI route: `/github-workspace`; backend route: authenticated JSON POST
  `/api/github/workspace`. Authentication endpoints live under
  `/api/github/auth/`. POST routes check the exact frontend Origin and
  JSON content type. Codespaces may rewrite the Origin to
  `http://localhost:5173`. The exception requires the current Codespace's
  configured public HTTPS origin (derived from GitHub's environment variables),
  a loopback proxy connection, exact forwarded host/protocol and matching
  Referer, and a session-bound CSRF token supplied by the authenticated
  session endpoint. Forwarded headers alone never authorize a request.
  Outside Codespaces, the original exact-origin check remains in effect. Only one workspace operation can run per GitHub user
  at a time.
- `backend/storage/github-workspace/users/<github-user-id>/` (ignored by
  Git) contains private per-user repository selections, usage figures,
  audit events and per-installation/repository clones. Previous
  Google-owner-scoped directories are preserved without being automatically
  assigned to any GitHub user. Re-select/re-clone repositories after upgrading;
  an operator should review and recover any unpushed old work manually.
- Optionally set an absolute `GITHUB_WORKSPACE_DIR` on a private persistent
  volume. Keep it inaccessible to untrusted local users. On ephemeral hosting
  working copies can be lost on restart/redeploy; push reviewed commits or
  back up the disk as appropriate. Use one backend process because
  authentication sessions are in memory and filesystem writes are serialized
  in that process. The backend deployment must include the root
  github-workspace directory and a Git executable. No database migration or
  additional package dependency is required.
- File edits are real working-tree edits. Stale saves are rejected; ignored
  files, symlinks, Git metadata, arbitrary filesystem paths, and binary files
  are not editable. Files up to 500 KB and up to 10,000 paths are shown.
  Git tracks files, so folders are created when adding a file.
- Git commands use argument arrays, a controlled environment, no shell,
  disabled hooks, no automatic submodule recursion, no arbitrary commands,
  and two-minute timeouts. Pull, push, branch rename/delete, merge/rebase,
  abort, file rename/delete and sync require confirmation.
- Pull is fast-forward only; pushes are never forced. Merge and rebase
  require a clean working tree; conflicts remain for review and staging.
  GitHub rules and branch protection apply. Pushes affecting workflow
  files may be rejected with the minimal App permissions. Do not broaden
  them unless required and explicitly approved.
- Cross-repository synchronization fetches a selected source branch into
  the target's isolated working copy. It reports the merge base, ahead/behind
  counts and changed files; merge or rebase is local until an explicit push.
  Both repositories must be authorized for the same signed-in GitHub user.
  Unrelated histories are not automatically merged. Rebase rewrites local
  commits and may prevent a normal push to a branch with published history.
- A normal push can trigger existing GitHub Actions and consume account
  allowance. The workspace cannot enforce account-level billing caps.
- Disconnect disables an installation locally for the signed-in GitHub
  user and preserves files; uninstall it in GitHub to revoke App access.
  Removing repository selection does not delete the clone or remote.
  If a remote URL changes, operator review is required before reopening
  the existing clone.

## Usage information

The signed-in GitHub user's REST API rate limits are fetched live; they
are not an independent installation quota.

Codespaces storage is fetched for the signed-in personal GitHub user from
`GET /users/{username}/settings/billing/usage/summary`, filtered to the
`codespaces` product and aggregated from the `grossQuantity` values of
the `codespaces_storage` and `codespaces_prebuild_storage` SKUs. Compute
SKUs are excluded from storage; known compute machine-hour SKUs are multiplied by their core counts for a separate core-hour total. The request uses the current UTC metered billing month
and GitHub API version `2026-03-10`. Metered billing periods run from the
first through the last day of each month in UTC; Codespaces storage is
measured hourly in GB-months.

Enable the GitHub App **Account permissions → Plan: Read-only** to use this
endpoint. It accepts GitHub App user access tokens. The usage summary API is
in public preview and may change. If the permission is missing or GitHub
does not make billing data available, the workspace shows the error and
does not calculate a zero balance.

The included Codespaces storage allowance defaults to 15 GB-month because
that is the target configured for this workspace; it can be changed in
Usage & Limits. The REST endpoint does not infer the user's plan or
included quota. The queried billing account is the GitHub user who signed
into MomentGrid, not the selected App installation. Organization billing
requires a separate organization-level permission and is not included.

The dated personal report (`GET /users/{username}/settings/billing/usage`) is read once per billing refresh for the same UTC month when the monthly storage summary is available. Only explicit GB-month storage quantities are charted; unknown units and missing dates remain unavailable. The estimate adds the average of the last three consecutive completed reported UTC days for the remaining calendar days (including the current partial day conservatively). It is not a guaranteed forecast; delayed data or changing storage can change it.

The overview can fetch personal billing without selecting an installation. Existing manual records remain scoped to the selected installation; without one, manual figures are saved to the signed-in user's personal workspace record. The personal target follows a selected personal plan or explicit storage override (default 15 GB-month / 120 core-hours for personal Free); it does not establish the actual plan. The page uses the shared MomentGrid theme and layout. No automatic paid services, new storage databases, background polling, billing changes or shutdown actions are enabled. Review GitHub's own budget controls to enforce a spending cap.

Actions usage, machine cores, spending and reset-date notes remain manual.
Remaining estimates are not spending limits. Unknown values are unavailable,
not zero. References:
[GitHub billing usage API](https://docs.github.com/en/rest/billing/usage)
[GitHub Codespaces billing](https://docs.github.com/en/billing/concepts/product-billing/github-codespaces)
[GitHub billing cycles](https://docs.github.com/en/billing/concepts/billing-cycles)
[GitHub included product usage](https://docs.github.com/en/billing/reference/product-usage-included).

## Verification

```bash
npm --prefix github-workspace test
npm --prefix backend test
npm --prefix frontend run build
```

Tests use temporary real Git repositories, mocked GitHub API responses and
real local Express HTTP requests to test OAuth state, PKCE, account switching,
refresh, logout, authorization and state isolation. No real credentials are
necessary. Live GitHub App authorization, remote access, Codespaces billing
data and browser-based end-to-end testing require a configured running
MomentGrid instance. The editor is a text editor, not a full IDE; stash,
arbitrary terminals, remote branch deletion and force pushes are not available.

Official documentation:
- [Register a GitHub App](https://docs.github.com/en/apps/creating-github-apps/registering-a-github-app/registering-a-github-app)
- [Generate a GitHub App user access token](https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/generating-a-user-access-token-for-a-github-app)
- [Refresh user access tokens](https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/refreshing-user-access-tokens)
- [User-accessible app installations](https://docs.github.com/en/rest/apps/installations#list-app-installations-accessible-to-the-user-access-token)
