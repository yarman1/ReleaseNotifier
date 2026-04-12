import fp from 'fastify-plugin';
import type { FastifyBaseLogger, FastifyPluginAsync } from 'fastify';
import cron from 'node-cron';
import type { SendMailOptions } from 'nodemailer';
import type { Queue } from 'bullmq';
import type { ReleaseCheckJob } from '../queues/release-check.queue.js';
import {
  createReleaseCheckQueue,
  createReleaseCheckWorker,
} from '../queues/release-check.queue.js';
import { SubscriptionRepository } from '../modules/subscriptions/subscription.repository.js';
import { sendNewReleaseEmail } from '../lib/mailer-notifications.js';

const pollerPlugin: FastifyPluginAsync = async (fastify) => {
  const queue = createReleaseCheckQueue(fastify.redis);
  const subscriptionRepository = new SubscriptionRepository(fastify.prisma);

  await queue.waitUntilReady();

  const worker = createReleaseCheckWorker({
    redis: fastify.redis,
    subscriptionRepository,
    logger: fastify.log,
    sendMail: fastify.mailer.sendMail.bind(fastify.mailer),
    onNewRelease: async (repo, tag) => {
      await notifySubscribers(
        repo,
        tag,
        subscriptionRepository,
        fastify.mailer.sendMail.bind(fastify.mailer),
      );
    },
  });

  // every one hour
  const task = cron.schedule('0 * * * *', () => {
    void enqueueActiveRepos(queue, subscriptionRepository, fastify.log);
  });

  await enqueueActiveRepos(queue, subscriptionRepository, fastify.log);

  fastify.addHook('onClose', async () => {
    await task.stop();
    await worker.close();
    await queue.close();
  });
};

async function enqueueActiveRepos(
  queue: Queue<ReleaseCheckJob>,
  subscriptionRepository: SubscriptionRepository,
  logger: FastifyBaseLogger,
): Promise<void> {
  const repos = await subscriptionRepository.findAllActiveRepos();

  for (const { repo } of repos) {
    await queue.add('check', { repo }, { jobId: `release-check_${repo}` });
  }

  logger.info(`Enqueued ${repos.length.toString()} repos for release check`);
}

async function notifySubscribers(
  repo: string,
  tag: string,
  subscriptionRepository: SubscriptionRepository,
  sendMail: (options: SendMailOptions) => Promise<void>,
): Promise<void> {
  const subscriptions = await subscriptionRepository.findActiveByRepoWithNewTag(repo, tag);

  for (const subscription of subscriptions) {
    await sendNewReleaseEmail(subscription, tag, sendMail);
    await subscriptionRepository.updateLastSeenTag(subscription.id, tag);
  }
}

export default fp(pollerPlugin, {
  name: 'poller',
  dependencies: ['redis', 'prisma', 'mailer'],
});
