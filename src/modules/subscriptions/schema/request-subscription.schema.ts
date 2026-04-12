import type { FastifySchema } from 'fastify';
import { ErrorSchema } from './error.schema';

export const requestSubscriptionSchema: FastifySchema = {
  summary: 'Subscribe to release notifications',
  description:
    'Subscribe an email to receive notifications about new releases of a GitHub repository. The repository is validated via GitHub API.',
  tags: ['subscriptions'],
  operationId: 'createSubscription',
  security: [],
  body: {
    type: 'object',
    required: ['email', 'repo'],
    description: 'Subscription request',
    properties: {
      email: { type: 'string', format: 'email' },
      repo: {
        type: 'string',
        pattern: '^[\\w.-]+/[\\w.-]+$',
        description: 'GitHub repo in owner/repo format',
      },
    },
    additionalProperties: false,
  },
  response: {
    200: { description: 'Subscribe to release notifications' },
    400: { description: 'Invalid input (e.g., invalid repo format)', ...ErrorSchema },
    404: { description: 'Repository not found on GitHub', ...ErrorSchema },
    409: { description: 'Email already subscribed to this repository', ...ErrorSchema },
    503: { description: 'GitHub API temporarily unavailable', ...ErrorSchema },
  },
};
