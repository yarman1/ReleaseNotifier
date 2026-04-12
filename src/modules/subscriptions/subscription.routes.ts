import type { FastifyPluginAsync } from 'fastify';
import fp from 'fastify-plugin';
import { SubscriptionService } from './subscription.service.js';
import { SubscriptionRepository } from './subscription.repository.js';
import {
  requestSubscriptionSchema,
  confirmSubscriptionSchema,
  unsubscribeSchema,
  listSubscriptionsSchema,
} from './schema/index.js';

const subscriptionsRoutes: FastifyPluginAsync = async (fastify) => {
  const service = new SubscriptionService(
    new SubscriptionRepository(fastify.prisma),
    fastify.redis,
    fastify.log,
    fastify.mailer.sendMail.bind(fastify.mailer),
  );

  fastify.get('/confirm/:token', { schema: confirmSubscriptionSchema }, async (request, reply) => {
    const { token } = request.params as { token: string };
    await service.confirmSubscription(token);
    return reply.status(200).send({ message: 'Subscription confirmed successfully' });
  });

  fastify.get('/unsubscribe/:token', { schema: unsubscribeSchema }, async (request, reply) => {
    const { token } = request.params as { token: string };
    await service.unsubscribe(token);
    return reply.status(200).send({ message: 'Unsubscribed successfully' });
  });

  fastify.post(
    '/subscribe',
    {
      schema: requestSubscriptionSchema,
    },
    async (request, reply) => {
      const { email, repo } = request.body as { email: string; repo: string };
      await service.requestSubscription(email, repo);
      return reply
        .status(200)
        .send({ message: 'Subscription successful. Confirmation email sent.' });
    },
  );

  // Authenticated endpoint
  fastify.get(
    '/subscriptions',
    {
      schema: listSubscriptionsSchema,
      onRequest: [fastify.authenticate],
    },
    async (request, reply) => {
      const { email } = request.query as { email: string };
      const subscriptions = await service.getActiveSubscriptions(email);
      return reply.status(200).send(subscriptions);
    },
  );

  return Promise.resolve();
};

export default fp(subscriptionsRoutes, {
  name: 'subscriptions-routes',
  dependencies: ['prisma', 'redis', 'mailer', 'authenticate'],
});
