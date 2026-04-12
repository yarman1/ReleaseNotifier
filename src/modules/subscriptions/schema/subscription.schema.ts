export const SubscriptionSchema = {
  type: 'object',
  properties: {
    email: { type: 'string', format: 'email' },
    repo: { type: 'string' },
    confirmed: { type: 'boolean' },
    last_seen_tag: { type: 'string' },
  },
} as const;
