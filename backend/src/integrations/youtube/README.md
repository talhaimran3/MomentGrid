# YouTube integration

The current implementation supports a single-owner Google OAuth connection.

## Google Cloud setup

1. Create or select a Google Cloud project.
2. Enable YouTube Data API v3.
3. Configure the OAuth consent screen for your private app.
4. Create a Web application OAuth client.
5. Add this exact callback URL to Authorized redirect URIs:
   `FRONTEND_ORIGIN/api/auth/google/callback`
   This assumes the frontend reverse-proxies `/api` requests to the backend, as the Vite development configuration does.
6. If the consent screen is in Testing mode, add the owner Google account to its Test users list.
7. Set GOOGLE_ALLOWED_EMAIL to the Google account that owns the MomentGrid workspace.

## Server configuration

Set these values privately in the backend environment:

- GOOGLE_CLIENT_ID
- GOOGLE_CLIENT_SECRET
- GOOGLE_REDIRECT_URI
- GOOGLE_ALLOWED_EMAIL
- DATABASE_URL
- JWT_SECRET (at least 32 characters)
- YOUTUBE_TOKEN_ENCRYPTION_KEY (base64-encoded 32-byte key)

Generate the two application secrets privately:

```bash
openssl rand -base64 48
openssl rand -base64 32
```

The first output is JWT_SECRET. The second output is YOUTUBE_TOKEN_ENCRYPTION_KEY. Do not put real secrets in Git or share them in chat.

## Google OAuth token lifetime

Google documents that refresh tokens issued to an external OAuth app left in Testing mode expire after 7 days when the app requests YouTube scopes. That is acceptable for an initial connection test, but it is not suitable for continuous unattended publishing. Before relying on background publishing, review the OAuth app's production status and any verification requirements. Refresh tokens can also be revoked or expire for other documented reasons.

## Security and current scope

- The allowed Google email is restricted by GOOGLE_ALLOWED_EMAIL.
- OAuth state is checked on the callback.
- The app session is an HttpOnly cookie.
- OAuth requests the YouTube read-only and upload scopes.
- Refresh tokens are encrypted with AES-256-GCM before PostgreSQL storage.
- Access tokens and refresh tokens are never returned to the frontend.
- The connected channel is saved as the single fixed `owner` record.

The Publishing workspace selects completed private R2 exports and records explicit approval before submitting a background YouTube upload. It defaults to Private and explicitly sets visibility, and stores an upload receipt only after YouTube returns a video ID. See the publishing module README for database and worker setup. Live upload access must be tested by the owner.
