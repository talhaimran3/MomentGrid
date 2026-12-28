# MomentGrid project conventions

- Work on main unless the user requests another branch.
- Keep the frontend in frontend/ and backend in backend/. The supporting Python tools live in backend/media-worker/.
- Use readable JavaScript, explicit service boundaries and simple code.
- Inspect existing implementation before changing business logic.
- Keep all credentials in environment variables and media outside Git. Do not commit tokens or local uploads.
- Use official authorized platform APIs. Do not bypass access restrictions or automatically download competitor content.
- Keep AI-produced strategy distinct from verified facts and private analytics. Human approval is required before publishing.
- Report which integrations are actually implemented and tested; never simulate success.

- Cloud-first by default: Neon PostgreSQL for metadata, private S3-compatible Cloudflare R2 for durable media, managed Redis, cloud-hosted API and separate workers. No dependency on the user's PC or local RTX 3070. Local storage/GPU are optional future providers.
- Browser clients access media only through authorized, short-lived signed URLs; never expose storage credentials or use public buckets for private projects. Treat worker disk as temporary and keep job status durable.

- Development infrastructure budget is GBP 0. Prefer free plans and open-source libraries, monitor usage allowances, and ask the user before paid services or upgrades. For queues use BullMQ and ioredis with a managed Redis TCP/TLS URL; no extra Upstash REST SDK is needed.
