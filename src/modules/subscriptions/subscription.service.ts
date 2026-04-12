import type { SubscriptionRepository } from '../../modules/subscriptions/subscription.repository';
import type { Subscription } from '../../generated/prisma/client';
import { SubscriptionStatus } from '../../generated/prisma/client';
import createError from 'http-errors';
import { checkRepoExists } from '../../lib/github';
import { HTTP_STATUS_CODES } from '../../consts/https-statuses.consts';
import type Redis from 'ioredis';
import type { FastifyBaseLogger } from 'fastify';
import type { SendMailOptions } from 'nodemailer';
import { sendConfirmationEmail, sendDeactivationEmails } from '../../lib/mailer-notifications';
import type { SubscriptionDTO } from '../../modules/subscriptions/dto/subscription.dto';

export class SubscriptionService {
  public constructor(
    private readonly repository: SubscriptionRepository,
    private readonly redis: Redis,
    private readonly logger: FastifyBaseLogger,
    private readonly sendMail: (options: SendMailOptions) => Promise<void>,
  ) {}

  public async requestSubscription(email: string, repo: string): Promise<void> {
    try {
      await checkRepoExists(repo, this.redis, this.logger);
    } catch (err) {
      if (createError.isHttpError(err) && err.statusCode === HTTP_STATUS_CODES.NOT_FOUND) {
        const byEmail = await this.repository.deactivateByRepoAndNotify(repo);
        await sendDeactivationEmails(byEmail, this.sendMail);

        throw createError.NotFound('Repository not found on GitHub');
      }
      throw err;
    }

    const existedSubscription: Subscription | null = await this.repository.findByEmailAndRepo(
      email,
      repo,
    );

    if (existedSubscription) {
      if (existedSubscription.status === SubscriptionStatus.ACTIVE) {
        throw createError.Conflict('Email already subscribed to this repository');
      }

      const updated = await this.repository.resetToken(existedSubscription.id);
      await this.repository.changeSubscriptionStatus(
        existedSubscription.id,
        SubscriptionStatus.PENDING,
      );

      await sendConfirmationEmail(updated, this.sendMail);
      return;
    }

    const subscription = await this.repository.create({ email, repo });
    await sendConfirmationEmail(subscription, this.sendMail);
  }

  public async confirmSubscription(token: string): Promise<void> {
    await this.changeSubscriptionStatusIfExist(token, SubscriptionStatus.ACTIVE);
  }

  public async unsubscribe(token: string): Promise<void> {
    await this.changeSubscriptionStatusIfExist(token, SubscriptionStatus.INACTIVE);
  }

  private async changeSubscriptionStatusIfExist(
    token: string,
    status: SubscriptionStatus,
  ): Promise<void> {
    const subscription = await this.repository.findByToken(token);

    if (!subscription) {
      throw createError.NotFound('Token not found');
    }

    if (subscription.status === status) {
      return;
    }

    await this.repository.changeSubscriptionStatus(subscription.id, status);
  }

  public async getActiveSubscriptions(email: string): Promise<SubscriptionDTO[]> {
    const subscriptions = await this.repository.findManyActiveByEmail(email);
    return subscriptions.map((s) => ({
      email: s.email,
      repo: s.repo,
      confirmed: s.status === SubscriptionStatus.ACTIVE,
      last_seen_tag: s.last_seen_tag,
    }));
  }
}
