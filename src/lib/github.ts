import type { Redis } from 'ioredis';
import createError from 'http-errors';
import { HTTP_STATUS_CODES } from '../consts/https-statuses.consts';
import type { FastifyBaseLogger } from 'fastify';

const GITHUB_API_BASE = 'https://api.github.com';
const CACHE_TTL_SECONDS = 10 * 60;
const CACHE_PREFIX = 'github:release:';

function getGithubHeaders(): Record<string, string> {
  return {
    Accept: 'application/vnd.github+json',
    ...(process.env.GITHUB_TOKEN && {
      Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
    }),
  };
}

export async function getLatestReleaseTag(
  repo: string,
  redis: Redis,
  logger: FastifyBaseLogger,
): Promise<string | null> {
  const cacheKey = `${CACHE_PREFIX}${repo}`;

  const cached = await redis.get(cacheKey);
  if (cached !== null) {
    return cached === '__null__' ? null : cached;
  }

  const response = await fetch(`${GITHUB_API_BASE}/repos/${repo}/releases/latest`, {
    headers: getGithubHeaders(),
  });

  if (response.status === HTTP_STATUS_CODES.NOT_FOUND) {
    await redis.set(cacheKey, '__null__', 'EX', CACHE_TTL_SECONDS);
    return null;
  }

  if (response.status === HTTP_STATUS_CODES.TOO_MANY_REQUESTS) {
    throw createError.ServiceUnavailable('Service temporary unavailable');
  }

  if (!response.ok) {
    logger.error({ status: response.status }, `Unexpected GitHub API response for ${repo}`);
    throw createError.ServiceUnavailable('Service temporarily unavailable');
  }

  const data = (await response.json()) as { tag_name: string };
  await redis.set(cacheKey, data.tag_name, 'EX', CACHE_TTL_SECONDS);
  return data.tag_name;
}

export async function checkRepoExists(
  repo: string,
  redis: Redis,
  logger: FastifyBaseLogger,
): Promise<void> {
  const cacheKey = `${CACHE_PREFIX}exists:${repo}`;

  const cached = await redis.get(cacheKey);
  if (cached !== null) {
    if (cached === 'false')
      throw createError(HTTP_STATUS_CODES.NOT_FOUND, `Repository ${repo} not found`);
    return;
  }

  const response = await fetch(`${GITHUB_API_BASE}/repos/${repo}`, {
    method: 'GET',
    headers: getGithubHeaders(),
  });

  if (response.status === HTTP_STATUS_CODES.OK) {
    await redis.set(cacheKey, 'true', 'EX', CACHE_TTL_SECONDS);
    return;
  }

  if (response.status === HTTP_STATUS_CODES.NOT_FOUND) {
    await redis.set(cacheKey, 'false', 'EX', CACHE_TTL_SECONDS);
    throw createError(HTTP_STATUS_CODES.NOT_FOUND, `Repository ${repo} not found`);
  }

  if (response.status === HTTP_STATUS_CODES.TOO_MANY_REQUESTS) {
    throw createError.ServiceUnavailable('Service temporary unavailable');
  }

  if (!response.ok) {
    logger.error({ status: response.status }, `Unexpected GitHub API response for ${repo}`);
    throw createError.ServiceUnavailable('Service temporarily unavailable');
  }
}
