import type { PrismaClient } from '../generated/prisma/client';
import type Redis from 'ioredis';
import type { SendMailOptions } from 'nodemailer';

type FastifyAuthFunction = (request: FastifyRequest, reply: FastifyReply) => Promise<void>;

declare module 'fastify' {
  interface FastifyInstance {
    prisma: PrismaClient;
    redis: Redis;
    authenticate: FastifyAuthFunction;
    mailer: {
      sendMail(options: SendMailOptions): Promise<void>;
    };
  }
}
