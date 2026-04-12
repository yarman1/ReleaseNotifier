import fp from 'fastify-plugin';
import type { FastifyError } from 'fastify';

export default fp(
  async (app) => {
    app.setErrorHandler((err: FastifyError, req, reply) => {
      const status = err.statusCode ?? 500;

      if (status >= 500) {
        req.log.error({ err }, 'unhandled error');
      }

      reply.status(status).send({
        error: err.name,
        message: status < 500 ? err.message : 'Internal server error',
        statusCode: status,
      });
    });

    return Promise.resolve();
  },
  { name: 'error-handler' },
);
