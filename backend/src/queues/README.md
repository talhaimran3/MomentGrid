# Queues

BullMQ uses ioredis with the Redis TCP/TLS URL (rediss:// for Upstash). No REST SDK is needed. The producer remains lazy and the API does not start a worker.

From backend/, with REDIS_URL set, use separate terminals:
- `npm run worker` — manually start one diagnostic worker.
- `npm run queue:submit` — submit one harmless diagnostic job.
- `npm run queue:status -- JOB_ID` — inspect state, progress and result.

The worker supports only the diagnostic job; it does not process or publish media. Do not upload media or credentials into queue data. Completed and failed jobs are retained up to 100 each; durable media metadata belongs in Neon.

The Connections page checks for a recent heartbeat, not job success. Heartbeats expire within 90 seconds, including after shutdown. A heartbeat is written every 30 seconds while the worker is running. Idle workers and heartbeat commands consume Redis allowance; start only when needed and monitor usage. Do not enable paid upgrades. A dedicated queue database should have eviction disabled.

Tests: `npm test` includes unit tests. Run the isolated real Redis integration test with `TEST_REDIS_URL=redis://127.0.0.1:6379 npm run test:queue` after starting a local Redis instance. It will not use Upstash or REDIS_URL and deletes only its unique test queue and heartbeat.
