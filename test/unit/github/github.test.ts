import { describe, it, expect, vi, beforeEach } from 'vitest';
import { checkRepoExists, getLatestReleaseTag } from '../../../src/lib/github';
import createError from 'http-errors';
import type { FastifyBaseLogger } from 'fastify';
import type Redis from 'ioredis';

const redisMocks = {
  get: vi.fn(),
  set: vi.fn(),
};

const loggerMocks = {
  error: vi.fn(),
  info: vi.fn(),
  warn: vi.fn(),
};

const mockRedis = redisMocks as unknown as Redis;
const mockLogger = loggerMocks as unknown as FastifyBaseLogger;

function mockFetch(status: number, body?: unknown): void {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue({
      status,
      ok: status >= 200 && status < 300,
      json: vi.fn().mockResolvedValue(body),
    }),
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.unstubAllGlobals();
  redisMocks.get.mockResolvedValue(null);
  redisMocks.set.mockResolvedValue('OK');
});

describe('getLatestReleaseTag', () => {
  it('should return cached value when Redis has it', async () => {
    redisMocks.get.mockResolvedValue('v1.0.0');

    const result = await getLatestReleaseTag('godotengine/godot', mockRedis, mockLogger);

    expect(result).toBe('v1.0.0');
  });

  it('should return null for cached __null__ sentinel', async () => {
    redisMocks.get.mockResolvedValue('__null__');

    const result = await getLatestReleaseTag('godotengine/godot', mockRedis, mockLogger);

    expect(result).toBeNull();
  });

  it('should fetch from GitHub on cache miss and cache the result', async () => {
    mockFetch(200, { tag_name: 'v1.2.3' });

    const result = await getLatestReleaseTag('godotengine/godot', mockRedis as never, mockLogger);

    expect(result).toBe('v1.2.3');
    expect(redisMocks.set).toHaveBeenCalledWith(
      'github:release:godotengine/godot',
      'v1.2.3',
      'EX',
      600,
    );
  });

  it('should return null and cache __null__ on 404', async () => {
    mockFetch(404);

    const result = await getLatestReleaseTag('godotengine/godot', mockRedis as never, mockLogger);

    expect(result).toBeNull();
    expect(redisMocks.set).toHaveBeenCalledWith(
      'github:release:godotengine/godot',
      '__null__',
      'EX',
      600,
    );
  });

  it('should throw 503 on rate limit (429)', async () => {
    mockFetch(429);

    await expect(
      getLatestReleaseTag('godotengine/godot', mockRedis as never, mockLogger),
    ).rejects.toSatisfy((err: unknown) => createError.isHttpError(err) && err.statusCode === 503);
  });

  it('should throw 503 and log on unexpected status', async () => {
    mockFetch(500);

    await expect(
      getLatestReleaseTag('godotengine/godot', mockRedis as never, mockLogger),
    ).rejects.toSatisfy((err: unknown) => createError.isHttpError(err) && err.statusCode === 503);

    expect(mockLogger.error).toHaveBeenCalledWith(
      { status: 500 },
      expect.stringContaining('godotengine/godot'),
    );
  });
});

describe('checkRepoExists', () => {
  it('should return without throwing when cache says repo exists', async () => {
    redisMocks.get.mockResolvedValue('true');

    await expect(
      checkRepoExists('godotengine/godot', mockRedis, mockLogger),
    ).resolves.toBeUndefined();
  });

  it('should throw 404 when cache says repo does not exist', async () => {
    redisMocks.get.mockResolvedValue('false');

    await expect(checkRepoExists('godotengine/godot', mockRedis, mockLogger)).rejects.toSatisfy(
      (err: unknown) => createError.isHttpError(err) && err.statusCode === 404,
    );
  });

  it('should cache true and resolve on 200', async () => {
    mockFetch(200);

    await expect(
      checkRepoExists('godotengine/godot', mockRedis as never, mockLogger),
    ).resolves.toBeUndefined();

    expect(redisMocks.set).toHaveBeenCalledWith(
      'github:release:exists:godotengine/godot',
      'true',
      'EX',
      600,
    );
  });

  it('should cache false and throw 404 on 404', async () => {
    mockFetch(404);

    await expect(
      checkRepoExists('godotengine/godot', mockRedis as never, mockLogger),
    ).rejects.toSatisfy((err: unknown) => createError.isHttpError(err) && err.statusCode === 404);

    expect(redisMocks.set).toHaveBeenCalledWith(
      'github:release:exists:godotengine/godot',
      'false',
      'EX',
      600,
    );
  });

  it('should throw 503 on rate limit (429)', async () => {
    mockFetch(429);

    await expect(
      checkRepoExists('godotengine/godot', mockRedis as never, mockLogger),
    ).rejects.toSatisfy((err: unknown) => createError.isHttpError(err) && err.statusCode === 503);
  });

  it('should throw 503 and log on unexpected status', async () => {
    mockFetch(500);

    await expect(
      checkRepoExists('godotengine/godot', mockRedis as never, mockLogger),
    ).rejects.toSatisfy((err: unknown) => createError.isHttpError(err) && err.statusCode === 503);

    expect(mockLogger.error).toHaveBeenCalledWith(
      { status: 500 },
      expect.stringContaining('godotengine/godot'),
    );
  });
});
