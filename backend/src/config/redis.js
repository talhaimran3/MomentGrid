// Both BullMQ and the connection probe use the same Redis TCP/TLS configuration.
export function redisConnectionOptions(value = process.env.REDIS_URL) {
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error('REDIS_URL must be a Redis connection URL.');
  }

  if (!['redis:', 'rediss:'].includes(url.protocol) || !url.hostname) {
    throw new Error('REDIS_URL must use redis:// or rediss://.');
  }
  if (url.hostname.endsWith('.upstash.io') && url.protocol !== 'rediss:') {
    throw new Error('Upstash Redis requires a TLS connection (rediss://).');
  }

  const db = Number(url.pathname.slice(1) || 0);
  if (!Number.isInteger(db) || db < 0) {
    throw new Error('REDIS_URL has an invalid database number.');
  }

  const options = {
    host: url.hostname,
    port: Number(url.port || 6379),
    db,
    connectTimeout: 4000
  };
  if (url.username) options.username = decodeURIComponent(url.username);
  if (url.password) options.password = decodeURIComponent(url.password);
  if (url.protocol === 'rediss:') options.tls = {};

  return options;
}
