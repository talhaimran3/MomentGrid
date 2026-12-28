import { Queue } from 'bullmq';
import { redisConnectionOptions } from '../config/redis.js';

import { MEDIA_QUEUE_NAME } from './media.constants.js';

let mediaQueue;

export function createMediaQueue(queueName = MEDIA_QUEUE_NAME, redisUrl = process.env.REDIS_URL) {
  const queue = new Queue(queueName, {
    connection: {
      ...redisConnectionOptions(redisUrl),
      maxRetriesPerRequest: 1,
      retryStrategy: attempts => attempts <= 2 ? attempts * 250 : null
    },
    defaultJobOptions: {
      attempts: 3,
      backoff: { type: 'exponential', delay: 1000 },
      removeOnComplete: 100,
      removeOnFail: 100
    }
  });
  queue.on('error', () => console.error('Media queue connection failed.'));
  return queue;
}

// Only open a Redis connection when an operation actually needs the queue.
export function getMediaQueue() {
  if (!mediaQueue) {
    mediaQueue = createMediaQueue();
  }
  return mediaQueue;
}

export async function closeMediaQueue() {
  if (mediaQueue) {
    await mediaQueue.close();
    mediaQueue = undefined;
  }
}
