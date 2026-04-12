import fp from 'fastify-plugin';
import { FastifyError } from 'fastify';

export default fp(
  async (app) => {
    app.setErrorHandler((err: FastifyError, req, reply) => {
      const status = err.statusCode ?? 500;

      if (status >= 500) {
        req.log.error({ err }, 'unhandled error');
      }

      reply.status(status).send({
        error: err.name ?? 'InternalServerError',
        message: status < 500 ? err.message : 'Internal server error',
        statusCode: status,
      });
    });
  },
  { name: 'error-handler' },
);
