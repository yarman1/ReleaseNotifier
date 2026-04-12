import { config } from 'dotenv';
config({ path: '.env.test' });

import { PrismaClient } from '../../src/generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

export const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

export async function cleanDb(): Promise<void> {
  await prisma.subscription.deleteMany();
}
