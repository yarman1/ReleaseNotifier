import type { FastifySchema } from 'fastify';
import { SubscriptionSchema } from './subscription.schema';
import { ErrorSchema } from './error.schema';

export const listSubscriptionsSchema: FastifySchema = {
  summary: 'Get subscriptions for an email',
  description: 'Returns all active subscriptions for the given email address.',
  tags: ['subscriptions'],
  operationId: 'getSubscriptions',
  querystring: {
    type: 'object',
    required: ['email'],
    description: 'Email address to look up subscriptions for',
    properties: {
      email: { type: 'string', format: 'email' },
    },
    additionalProperties: false,
  },
  response: {
    200: {
      description: 'Successful operation - list of subscriptions returned',
      type: 'array',
      items: SubscriptionSchema,
    },
    400: { description: 'Invalid email', ...ErrorSchema },
  },
};
