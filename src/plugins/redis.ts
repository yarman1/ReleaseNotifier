import fp from 'fastify-plugin';
import Redis from 'ioredis';
import { env } from '../lib/config.js';

export default fp(
  async (app) => {
    const redis = new Redis(env.REDIS_URL, {
      maxRetriesPerRequest: null,
      enableReadyCheck: true,
      lazyConnect: true,
    });

    await redis.connect();

    app.decorate('redis', redis);
    app.addHook('onClose', () => redis.quit());
  },
  { name: 'redis' },
);
