import fp from 'fastify-plugin';
import type { FastifyPluginAsync, FastifyRequest, FastifyReply } from 'fastify';
import createError from 'http-errors';
import { env } from '../lib/config.js';

const API_KEY_HEADER = 'x-api-key';

const authenticatePlugin: FastifyPluginAsync = async (fastify) => {
  fastify.decorate(
    'authenticate',
    async (request: FastifyRequest, _reply: FastifyReply): Promise<void> => {
      const apiKey = request.headers[API_KEY_HEADER];

      if (!apiKey || typeof apiKey !== 'string') {
        throw createError.Unauthorized('Missing API key');
      }

      if (apiKey !== env.API_KEY) {
        throw createError.Forbidden('Invalid API key');
      }
    },
  );

  return Promise.resolve();
};

export default fp(authenticatePlugin, { name: 'authenticate' });
