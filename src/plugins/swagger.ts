import fp from 'fastify-plugin';
import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import { env } from '../lib/config.js';

export default fp(
  async (app) => {
    await app.register(swagger, {
      openapi: {
        openapi: '3.0.3',
        info: {
          title: 'ReleaseNotifier API',
          description: '',
          version: '1.0.0',
        },
        servers: [{ url: `http://localhost:${env.PORT}`, description: 'Local' }],
        components: {
          securitySchemes: {
            apiKey: {
              type: 'apiKey',
              in: 'header',
              name: 'x-api-key',
            },
          },
        },
        security: [{ apiKey: [] }],
        tags: [],
      },
    });
    if (env.NODE_ENV !== 'production') {
      await app.register(swaggerUi, {
        routePrefix: '/docs',
        uiConfig: {
          docExpansion: 'list',
          deepLinking: true,
          tryItOutEnabled: true,
        },
        staticCSP: true,
      });
    }
  },
  { name: 'swagger' },
);
