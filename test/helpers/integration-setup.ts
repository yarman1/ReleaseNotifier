import { config } from 'dotenv';
import { beforeAll, afterAll, beforeEach } from 'vitest';
import { cleanDb, prisma } from './db';

config({ path: '.env.test' });

beforeAll(async () => {
  await prisma.$connect();
});

afterAll(async () => {
  await prisma.$disconnect();
});

beforeEach(async () => {
  await cleanDb();
});
