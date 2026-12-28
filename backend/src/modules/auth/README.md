# Authentication

Single-user Google OAuth sign-in is implemented for the private MomentGrid owner account.

The backend checks GOOGLE_ALLOWED_EMAIL, validates the Google ID token, verifies OAuth state, and issues a short-lived HttpOnly session cookie. API diagnostics and YouTube connection endpoints require that session.

There is no public registration, multi-user account system, password login or role management.
