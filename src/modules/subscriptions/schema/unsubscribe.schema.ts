import type { FastifySchema } from 'fastify';
import { ErrorSchema } from './error.schema';

export const unsubscribeSchema: FastifySchema = {
  summary: 'Unsubscribe from release notifications',
  description: 'Unsubscribes an email from release notifications using the token sent in emails.',
  tags: ['subscriptions'],
  operationId: 'unsubscribe',
  security: [],
  params: {
    type: 'object',
    required: ['token'],
    description: 'Unsubscribe token',
    properties: {
      token: { type: 'string', format: 'uuid' },
    },
    additionalProperties: false,
  },
  response: {
    200: { description: 'Unsubscribed successfully' },
    400: { description: 'Invalid token', ...ErrorSchema },
    404: { description: 'Token not found', ...ErrorSchema },
  },
};
