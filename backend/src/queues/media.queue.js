import { Queue } from 'bullmq';
import { redisConnectionOptions } from '../config/redis.js';

let mediaQueue;

// Only open a Redis connection when an operation actually needs the queue.
export function getMediaQueue() {
  if (!mediaQueue) {
    mediaQueue = new Queue('momentgrid-media', {
      connection: {
        ...redisConnectionOptions(),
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
    mediaQueue.on('error', () => console.error('Media queue connection failed.'));
  }
  return mediaQueue;
}

export async function closeMediaQueue() {
  if (mediaQueue) {
    await mediaQueue.close();
    mediaQueue = undefined;
  }
}
