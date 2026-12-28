# MomentGrid project conventions

- Work on main unless the user requests another branch.
- Keep the frontend in frontend/ and backend in backend/. The supporting Python tools live in backend/media-worker/.
- Use readable JavaScript, explicit service boundaries and simple code.
- Inspect existing implementation before changing business logic.
- Keep all credentials in environment variables and media outside Git. Do not commit tokens or local uploads.
- Use official authorized platform APIs. Do not bypass access restrictions or automatically download competitor content.
- Keep AI-produced strategy distinct from verified facts and private analytics. Human approval is required before publishing.
- Report which integrations are actually implemented and tested; never simulate success.
