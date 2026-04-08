import type { PrismaClient } from '../../generated/prisma'
import type Redis from 'ioredis'

declare module 'fastify' {
  interface FastifyInstance {
    prisma: PrismaClient
    redis: Redis
    authenticate: FastifyAuthFunction
  }

  interface FastifyRequest {
    apiKey?: {
      id: string
      maxRequests: number
      windowMs: number
    }
  }
}
