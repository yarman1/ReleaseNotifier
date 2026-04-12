import { env } from '../../../src/lib/config';
import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { buildTestApp } from '../../helpers/build-app';
import { prisma } from '../../helpers/db';
import { SubscriptionStatus } from '../../../src/generated/prisma/client';
import createError from 'http-errors';

vi.mock('../../../src/lib/github', () => ({
  checkRepoExists: vi.fn().mockResolvedValue(undefined),
  getLatestReleaseTag: vi.fn().mockResolvedValue('v1.0.0'),
}));

vi.mock('../../../src/lib/mailer-notifications', () => ({
  sendConfirmationEmail: vi.fn().mockResolvedValue(undefined),
  sendDeactivationEmails: vi.fn().mockResolvedValue(undefined),
  sendNewReleaseEmail: vi.fn().mockResolvedValue(undefined),
}));

let app: FastifyInstance;

beforeAll(async () => {
  app = await buildTestApp();
});

afterAll(async () => {
  await app.close();
});

describe('POST /subscribe', () => {
  it('should create a new subscription and return 200', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/subscribe',
      payload: { email: 'test@example.com', repo: 'godotengine/godot' },
    });

    expect(res.statusCode).toBe(200);

    const subscription = await prisma.subscription.findFirst({
      where: { email: 'test@example.com', repo: 'godotengine/godot' },
    });
    expect(subscription).not.toBeNull();
    expect(subscription?.status).toBe(SubscriptionStatus.PENDING);
  });

  it('should return 400 for invalid email', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/subscribe',
      payload: { email: 'not-an-email', repo: 'godotengine/godot' },
    });

    expect(res.statusCode).toBe(400);
  });

  it('should return 400 for invalid repo format', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/subscribe',
      payload: { email: 'test@example.com', repo: 'invalid-repo' },
    });

    expect(res.statusCode).toBe(400);
  });

  it('should return 400 for missing fields', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/subscribe',
      payload: { email: 'test@example.com' },
    });

    expect(res.statusCode).toBe(400);
  });

  it('should return 404 if repo does not exist on GitHub', async () => {
    const { checkRepoExists } = await import('../../../src/lib/github');
    vi.mocked(checkRepoExists).mockRejectedValueOnce(createError.NotFound('Repository not found'));

    const res = await app.inject({
      method: 'POST',
      url: '/subscribe',
      payload: { email: 'test@example.com', repo: 'nonexistent/repo' },
    });

    expect(res.statusCode).toBe(404);
  });

  it('should return 409 if already actively subscribed', async () => {
    await prisma.subscription.create({
      data: {
        email: 'test@example.com',
        repo: 'godotengine/godot',
        status: SubscriptionStatus.ACTIVE,
      },
    });

    const res = await app.inject({
      method: 'POST',
      url: '/subscribe',
      payload: { email: 'test@example.com', repo: 'godotengine/godot' },
    });

    expect(res.statusCode).toBe(409);
  });

  it('should resubscribe if subscription is INACTIVE', async () => {
    await prisma.subscription.create({
      data: {
        email: 'test@example.com',
        repo: 'godotengine/godot',
        status: SubscriptionStatus.INACTIVE,
      },
    });

    const res = await app.inject({
      method: 'POST',
      url: '/subscribe',
      payload: { email: 'test@example.com', repo: 'godotengine/godot' },
    });

    expect(res.statusCode).toBe(200);

    const subscription = await prisma.subscription.findFirst({
      where: { email: 'test@example.com', repo: 'godotengine/godot' },
    });
    expect(subscription?.status).toBe(SubscriptionStatus.PENDING);
  });

  it('should return 503 if GitHub API is unavailable', async () => {
    const { checkRepoExists } = await import('../../../src/lib/github');
    vi.mocked(checkRepoExists).mockRejectedValueOnce(
      createError.ServiceUnavailable('GitHub unavailable'),
    );

    const res = await app.inject({
      method: 'POST',
      url: '/subscribe',
      payload: { email: 'test@example.com', repo: 'godotengine/godot' },
    });

    expect(res.statusCode).toBe(503);
  });
});

describe('GET /confirm/:token', () => {
  it('should confirm a PENDING subscription', async () => {
    const sub = await prisma.subscription.create({
      data: {
        email: 'test@example.com',
        repo: 'godotengine/godot',
        status: SubscriptionStatus.PENDING,
      },
    });

    const res = await app.inject({
      method: 'GET',
      url: `/confirm/${sub.token as string}`,
    });

    expect(res.statusCode).toBe(200);

    const updated = await prisma.subscription.findUnique({ where: { id: sub.id } });
    expect(updated?.status).toBe(SubscriptionStatus.ACTIVE);
  });

  it('should return 404 for unknown token', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/confirm/00000000-0000-0000-0000-000000000000',
    });

    expect(res.statusCode).toBe(404);
  });

  it('should be idempotent if already ACTIVE', async () => {
    const sub = await prisma.subscription.create({
      data: {
        email: 'test@example.com',
        repo: 'godotengine/godot',
        status: SubscriptionStatus.ACTIVE,
      },
    });

    const res = await app.inject({
      method: 'GET',
      url: `/confirm/${sub.token as string}`,
    });

    expect(res.statusCode).toBe(200);

    const updated = await prisma.subscription.findUnique({ where: { id: sub.id } });
    expect(updated?.status).toBe(SubscriptionStatus.ACTIVE);
  });
});

describe('GET /unsubscribe/:token', () => {
  it('should unsubscribe an ACTIVE subscription', async () => {
    const sub = await prisma.subscription.create({
      data: {
        email: 'test@example.com',
        repo: 'godotengine/godot',
        status: SubscriptionStatus.ACTIVE,
      },
    });

    const res = await app.inject({
      method: 'GET',
      url: `/unsubscribe/${sub.token as string}`,
    });

    expect(res.statusCode).toBe(200);

    const updated = await prisma.subscription.findUnique({ where: { id: sub.id } });
    expect(updated?.status).toBe(SubscriptionStatus.INACTIVE);
  });

  it('should unsubscribe a PENDING subscription', async () => {
    const sub = await prisma.subscription.create({
      data: {
        email: 'test@example.com',
        repo: 'godotengine/godot',
        status: SubscriptionStatus.PENDING,
      },
    });

    const res = await app.inject({
      method: 'GET',
      url: `/unsubscribe/${sub.token as string}`,
    });

    expect(res.statusCode).toBe(200);

    const updated = await prisma.subscription.findUnique({ where: { id: sub.id } });
    expect(updated?.status).toBe(SubscriptionStatus.INACTIVE);
  });

  it('should return 404 for unknown token', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/unsubscribe/00000000-0000-0000-0000-000000000000',
    });

    expect(res.statusCode).toBe(404);
  });

  it('should be idempotent if already INACTIVE', async () => {
    const sub = await prisma.subscription.create({
      data: {
        email: 'test@example.com',
        repo: 'godotengine/godot',
        status: SubscriptionStatus.INACTIVE,
      },
    });

    const res = await app.inject({
      method: 'GET',
      url: `/unsubscribe/${sub.token as string}`,
    });

    expect(res.statusCode).toBe(200);
  });
});

describe('GET /subscriptions', () => {
  it('should return active subscriptions for an email', async () => {
    await prisma.subscription.createMany({
      data: [
        { email: 'test@example.com', repo: 'godotengine/godot', status: SubscriptionStatus.ACTIVE },
        { email: 'test@example.com', repo: 'microsoft/vscode', status: SubscriptionStatus.ACTIVE },
        { email: 'test@example.com', repo: 'facebook/react', status: SubscriptionStatus.INACTIVE },
      ],
    });

    const res = await app.inject({
      method: 'GET',
      url: '/subscriptions?email=test@example.com',
      headers: {
        'x-api-key': env.API_KEY,
      },
    });

    expect(res.statusCode).toBe(200);
    const body = res.json<Array<{ repo: string; confirmed: boolean }>>();
    expect(body).toHaveLength(2);
    expect(body.every((s) => s.confirmed)).toBe(true);
    expect(body.map((s) => s.repo)).toContain('godotengine/godot');
    expect(body.map((s) => s.repo)).toContain('microsoft/vscode');
  });

  it('should return empty array if no active subscriptions', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/subscriptions?email=nobody@example.com',
      headers: {
        'x-api-key': env.API_KEY,
      },
    });

    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual([]);
  });

  it('should return 400 for missing email', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/subscriptions',
      headers: {
        'x-api-key': env.API_KEY,
      },
    });

    expect(res.statusCode).toBe(400);
  });

  it('should return 400 for invalid email', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/subscriptions?email=not-an-email',
      headers: {
        'x-api-key': env.API_KEY,
      },
    });

    expect(res.statusCode).toBe(400);
  });
});
