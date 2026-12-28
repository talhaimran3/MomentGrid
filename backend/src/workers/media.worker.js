import { Worker } from 'bullmq';
import { redisConnectionOptions } from '../config/redis.js';
import {
  MEDIA_QUEUE_NAME, HEARTBEAT_INTERVAL_MS, HEARTBEAT_TTL_SECONDS, heartbeatKey,
  RENDER_CHECK_TTL_SECONDS, renderCheckKey, analysisCheckKey
} from '../queues/media.constants.js';
import { processMediaJob } from './media.processor.js';

export async function startMediaWorker(queueName = MEDIA_QUEUE_NAME, redisUrl = process.env.REDIS_URL) {
  const worker = new Worker(queueName, job => processMediaJob(job, async (result, kind) => {
    const client = await worker.client;
    const key = kind ? analysisCheckKey(kind, queueName) : renderCheckKey(queueName);
    await client.set(key, JSON.stringify(result), 'EX', RENDER_CHECK_TTL_SECONDS);
  }), {
    connection: {
      ...redisConnectionOptions(redisUrl),
      maxRetriesPerRequest: null,
      retryStrategy: attempts => attempts <= 3 ? attempts * 1000 : null
    },
    concurrency: 1,
    drainDelay: 30
  });
  worker.on('error', () => console.error('Media worker connection or processing error.'));
  let heartbeatRunning = false;
  let stopped = false;
  let timer;
  async function heartbeat() {
    if (heartbeatRunning || stopped || worker.closing || !worker.isRunning()) return;
    heartbeatRunning = true;
    try {
      const client = await worker.client;
      if (client.status === 'ready' && !stopped) {
        await client.set(heartbeatKey(queueName), String(Date.now()), 'EX', HEARTBEAT_TTL_SECONDS);
      }
    } catch {
      console.error('Media worker heartbeat failed.');
    } finally {
      heartbeatRunning = false;
    }
  }

  try {
    await worker.waitUntilReady();
    await heartbeat();
    timer = setInterval(heartbeat, HEARTBEAT_INTERVAL_MS);
    timer.unref();
  } catch (error) {
    await worker.close();
    throw error;
  }

  return {
    worker,
    async close() {
      stopped = true;
      clearInterval(timer);
      await worker.close();
    }
  };
}
