import type { FastifySchema } from 'fastify';
import { ErrorSchema } from './error.schema';

export const confirmSubscriptionSchema: FastifySchema = {
  summary: 'Confirm email subscription',
  description: 'Confirms a subscription using the token sent in the confirmation email.',
  tags: ['subscriptions'],
  operationId: 'confirmSubscription',
  security: [],
  params: {
    type: 'object',
    required: ['token'],
    description: 'Confirmation token',
    properties: {
      token: { type: 'string', format: 'uuid' },
    },
    additionalProperties: false,
  },
  response: {
    200: { description: 'Subscription confirmed successfully' },
    400: { description: 'Invalid token', ...ErrorSchema },
    404: { description: 'Token not found', ...ErrorSchema },
  },
};
