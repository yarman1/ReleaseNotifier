import type { FastifyInstance } from 'fastify';
import Fastify from 'fastify';
import autoload from '@fastify/autoload';
import { join } from 'node:path';
import { env } from './lib/config.js';
import staticPlugin from '@fastify/static';

export function buildApp(opts: Record<string, unknown> = {}): FastifyInstance {
  const app = Fastify({
    logger:
      env.NODE_ENV === 'test'
        ? false
        : {
            level: env.LOG_LEVEL,
            transport:
              env.NODE_ENV === 'development'
                ? { target: 'pino-pretty', options: { colorize: true } }
                : undefined,
          },
    ...opts,
  });

  app.register(autoload, {
    dir: join(__dirname, 'plugins'),
    options: { ...opts },
  });

  app.register(autoload, {
    dir: join(__dirname, 'modules'),
    matchFilter: /routes\.(ts|js)$/,
    dirNameRoutePrefix: false,
  });

  app.register(staticPlugin, {
    root: join(__dirname, '../views'),
    prefix: '/',
  });

  return app;
}

export type App = ReturnType<typeof buildApp>;
