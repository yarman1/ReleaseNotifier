import type { FastifyInstance } from 'fastify'
import Fastify from 'fastify'
import autoload from '@fastify/autoload'
import { join } from 'node:path'
import { env } from './lib/config.js'

export function buildApp(opts: Record<string, unknown> = {}): FastifyInstance {
  const app = Fastify({
    logger: env.NODE_ENV !== 'test',
    ...opts,
  })

  app.register(autoload, {
    dir: join(__dirname, 'plugins'),
    options: { ...opts },
  })

  app.register(autoload, {
    dir: join(__dirname, 'modules'),
    matchFilter: /routes\.ts$/,
    options: { prefix: '/api' },
  })

  return app
}

export type App = ReturnType<typeof buildApp>
