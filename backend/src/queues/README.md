# Queues

Node.js uses BullMQ with its ioredis TCP/TLS client and the Upstash Redis database. No REST SDK or REST token is needed.

- Set REDIS_URL in the backend and worker environment to the TCP connection URL (rediss:// for Upstash).
- getMediaQueue() in media.queue.js lazily creates a shared producer; use its add() method when a media job is implemented, and closeMediaQueue() at shutdown.
- The queue is not started on web-service startup. Job processors and worker entry points are not implemented yet.
- Queue settings cap retained completed and failed jobs and retry failed work up to three attempts. Videos stay in private R2; persistent project metadata belongs in Neon.
- Keep Upstash on its free plan. BullMQ workers may issue commands even when idle; monitor command usage, avoid automatic paid upgrades and do not start continuous workers until the workload and budget are reviewed.
- Disable eviction for a dedicated BullMQ Redis database to prevent loss of queue keys.
