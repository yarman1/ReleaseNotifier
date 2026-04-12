import Fastify from 'fastify';
import type { FastifyInstance } from 'fastify';
import prismaPlugin from '@/plugins/prisma';
import redisPlugin from '@/plugins/redis';
import mailerPlugin from '@/plugins/mailer';
import authenticatePlugin from '@/plugins/authenticate';
import errorHandlerPlugin from '@/plugins/error-handler';
import subscriptionsRoutes from '@/modules/subscriptions/subscription.routes';

export async function buildTestApp(): Promise<FastifyInstance> {
  const app = Fastify({ logger: false });

  await app.register(prismaPlugin);
  await app.register(redisPlugin);
  await app.register(mailerPlugin, { testing: true } as Record<string, unknown>);
  await app.register(authenticatePlugin);
  await app.register(errorHandlerPlugin);
  await app.register(subscriptionsRoutes, { prefix: '/api' });

  return app;
}
