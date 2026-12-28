# Queues

BullMQ uses ioredis with the Redis TCP/TLS URL (rediss:// for Upstash). No REST SDK is needed. The producer remains lazy and the API does not start a worker.

From backend/, with REDIS_URL set, use separate terminals:
- `npm run worker` — manually start one diagnostic worker.
- `npm run queue:submit` — submit one harmless diagnostic job.
- `npm run queue:render-test` — submit one opt-in FFmpeg diagnostic job.
- `npm run queue:scene-test`, `npm run queue:duplicate-test`, `npm run queue:transcription-test` — synthetic Python analysis diagnostics (install worker dependencies and download the model explicitly).
- `npm run queue:status -- JOB_ID` — inspect state, progress and result.

The worker supports queue, synthetic rendering and synthetic media analysis diagnostics only; it does not process user media or publish. Do not upload media or credentials into queue data. Completed and failed jobs are retained up to 100 each; durable media metadata belongs in Neon.

The Connections page checks for a recent heartbeat and the last FFmpeg and Python diagnostic results (expire after 24 hours). Neither verifies user-media processing. Heartbeats expire within 90 seconds, including after shutdown. A heartbeat is written every 30 seconds while the worker is running. Idle workers and heartbeat commands consume Redis allowance; start only when needed and monitor usage. Do not enable paid upgrades. A dedicated queue database should have eviction disabled.

Tests: `npm test` includes unit tests. Run the isolated real Redis integration test with `TEST_REDIS_URL=redis://127.0.0.1:6379 npm run test:queue` after starting a local Redis instance. It will not use Upstash or REDIS_URL and deletes only its unique test queue and diagnostic keys. Set `TEST_FFMPEG=1` as well to exercise the real FFmpeg rendering and failure paths.
