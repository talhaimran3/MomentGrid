# Authentication

- MomentGrid sign-in uses Google OpenID Connect (`openid`, `email`, `profile`) and the server-side `mg_session` HttpOnly cookie.
- Google identity login does not require a YouTube channel, YouTube scopes, a database connection, or the YouTube refresh-token encryption key.
- YouTube authorization is a separate, authenticated flow started from Connections. It requests YouTube read/upload scopes and stores the encrypted refresh token in the database.
- The OAuth state and purpose cookies are HttpOnly, SameSite=Lax, short-lived, and scoped to the Google callback.
- Logout is a same-origin POST that expires the app session and any pending OAuth state cookies.
- The frontend checks `/api/auth/session` on load and uses the saved, allowlisted destination after successful login.
