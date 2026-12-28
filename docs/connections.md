# Connections and services

Open /connections in the frontend; the root redirects there during the initial scaffold.

- Connected: actual read-only probe succeeded for the API, PostgreSQL, Redis or R2.
- Configured, unverified: settings exist, but provider credentials/access have not been verified. No AI or search requests are made.
- Not configured: required settings are missing.
- Check failed: a configured infrastructure probe failed or timed out. It does not automatically mean the service is unavailable (e.g. R2 token permissions may restrict bucket probing).
- Not implemented: a worker, scheduler or publishing capability has no implementation.
- Not checked: the frontend has not retrieved a status snapshot.

Copy backend/.env.example to backend/.env and set NODE_ENV=development only for a private development instance. Configure the service credentials there. GET /api/connections is development-only and intentionally returns 403 outside explicit development mode until authentication is implemented. Never expose the development diagnostics endpoint over a public service. No raw provider exceptions, endpoint addresses or secrets are returned. Refreshing performs read-only infrastructure operations and may count against provider quotas. This checks liveness and configuration, not application readiness, account ownership, migrations or upload permissions.

For static hosting, configure an SPA history fallback to index.html so /connections can be opened directly.
