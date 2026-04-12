import { Queue, Worker, type Job } from 'bullmq';
import type { Redis } from 'ioredis';
import type { FastifyBaseLogger } from 'fastify';
import { checkRepoExists, getLatestReleaseTag } from '../lib/github.js';
import type { SubscriptionRepository } from '../modules/subscriptions/subscription.repository';
import type { SendMailOptions } from 'nodemailer';
import { sendDeactivationEmails } from '../lib/mailer-notifications';
import createError from 'http-errors';
import { HTTP_STATUS_CODES } from '../consts/https-statuses.consts';

const QUEUE_NAME = 'release-check';

export interface ReleaseCheckJob {
  repo: string;
}

export interface ReleaseCheckDeps {
  redis: Redis;
  subscriptionRepository: SubscriptionRepository;
  onNewRelease: (repo: string, tag: string) => Promise<void>;
  sendMail: (options: SendMailOptions) => Promise<void>;
  logger: FastifyBaseLogger;
}

export function createReleaseCheckQueue(redis: Redis): Queue<ReleaseCheckJob> {
  return new Queue<ReleaseCheckJob>(QUEUE_NAME, {
    connection: redis,
    defaultJobOptions: {
      attempts: 3,
      backoff: {
        type: 'exponential',
        // 5 min -> 10 min -> 20 min
        // totally 35 min
        delay: 5 * 60 * 1000,
      },
      removeOnComplete: true,
      removeOnFail: 100,
    },
  });
}

export function createReleaseCheckWorker(deps: ReleaseCheckDeps): Worker<ReleaseCheckJob> {
  const worker = new Worker<ReleaseCheckJob>(
    QUEUE_NAME,
    async (job: Job<ReleaseCheckJob>) => {
      const { repo } = job.data;
      deps.logger.info(`Checking release for ${repo} (attempt ${job.attemptsMade.toString()})`);

      const tag = await getLatestReleaseTag(repo, deps.redis, deps.logger);

      if (tag === null) {
        try {
          await checkRepoExists(repo, deps.redis, deps.logger);
          deps.logger.info(`Repo ${repo} has no releases yet, skipping`);
        } catch (err) {
          if (createError.isHttpError(err) && err.statusCode === HTTP_STATUS_CODES.NOT_FOUND) {
            deps.logger.warn(`Repo ${repo} not found, deactivating subscriptions`);
            const byEmail = await deps.subscriptionRepository.deactivateByRepoAndNotify(repo);
            await sendDeactivationEmails(byEmail, deps.sendMail);
          } else {
            throw err;
          }
        }
        return;
      }

      await deps.onNewRelease(repo, tag);
    },
    {
      connection: deps.redis,
      concurrency: 5,
    },
  );

  worker.on('failed', (job, err) => {
    if (!job) return;
    deps.logger.error(
      { err, repo: job.data.repo, attempts: job.attemptsMade },
      `Job failed for ${job.data.repo}`,
    );
  });

  worker.on('error', (err) => {
    deps.logger.error({ err }, 'Worker error');
  });

  return worker;
}
