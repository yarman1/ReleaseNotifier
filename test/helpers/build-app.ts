import { buildApp } from '@/app'
import { PrismaClient } from '@/generated/prisma/client'

interface TestAppOptions {
  prisma?: PrismaClient
  skipRedis?: boolean
}

export function buildTestApp(opts: TestAppOptions = {}) {
  return buildApp({
    logger: false,
    testing: true,
    ...opts,
  })
}

// usage in tests:
// const app = buildTestApp()
// await app.ready()
// const res = await app.inject({ method: 'GET', url: '/api/users' })
// await app.close()
