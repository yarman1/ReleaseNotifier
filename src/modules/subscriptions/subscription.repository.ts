import { Prisma, SubscriptionStatus } from '../../generated/prisma/client';
import type { PrismaClient, Subscription } from '../../generated/prisma/client';
import { PRISMA_ERROR_CODES } from '../../consts/prisma.consts';
import * as crypto from 'node:crypto';

type SubscriptionCreateDTO = Prisma.SubscriptionCreateInput;

export class SubscriptionRepository {
  public constructor(private readonly prisma: PrismaClient) {}

  public create(data: SubscriptionCreateDTO): Promise<Subscription> {
    return this.prisma.subscription.create({ data });
  }

  public findByToken(token: string): Promise<Subscription | null> {
    return this.prisma.subscription.findUnique({ where: { token } });
  }

  public findByEmailAndRepo(email: string, repo: string): Promise<Subscription | null> {
    return this.prisma.subscription.findUnique({
      where: {
        email_repo: {
          email,
          repo,
        },
      },
    });
  }

  public async changeSubscriptionStatus(id: number, status: SubscriptionStatus): Promise<boolean> {
    try {
      await this.prisma.subscription.update({
        where: { id },
        data: { status },
      });
      return true;
    } catch (err) {
      if (
        err instanceof Prisma.PrismaClientKnownRequestError &&
        err.code === PRISMA_ERROR_CODES.RECORD_NOT_FOUND
      ) {
        return false;
      }
      throw err;
    }
  }

  public findActiveByRepoWithNewTag(repo: string, tag: string): Promise<Subscription[]> {
    return this.prisma.subscription.findMany({
      where: {
        repo,
        status: SubscriptionStatus.ACTIVE,
        OR: [{ last_seen_tag: null }, { last_seen_tag: { not: tag } }],
      },
    });
  }

  public async updateLastSeenTag(id: number, tag: string): Promise<void> {
    await this.prisma.subscription.update({
      where: { id },
      data: { last_seen_tag: tag },
    });
  }

  public findAllActiveRepos(): Promise<Pick<Subscription, 'repo'>[]> {
    return this.prisma.subscription.findMany({
      where: { status: SubscriptionStatus.ACTIVE },
      select: { repo: true },
      distinct: ['repo'],
    });
  }

  public async deactivateByRepoAndNotify(repo: string): Promise<Map<string, string[]>> {
    const subscriptions = await this.findManyActiveByRepo(repo);

    await this.prisma.subscription.updateMany({
      where: { repo, status: SubscriptionStatus.ACTIVE },
      data: { status: SubscriptionStatus.INACTIVE, token: null },
    });

    const byEmail = new Map<string, string[]>();
    for (const sub of subscriptions) {
      const repos = byEmail.get(sub.email) ?? [];
      repos.push(sub.repo);
      byEmail.set(sub.email, repos);
    }

    return byEmail;
  }

  public findManyActiveByRepo(repo: string): Promise<Subscription[]> {
    return this.prisma.subscription.findMany({
      where: { repo, status: SubscriptionStatus.ACTIVE },
    });
  }

  public findManyActiveByEmail(email: string): Promise<Subscription[]> {
    return this.prisma.subscription.findMany({
      where: { email, status: SubscriptionStatus.ACTIVE },
    });
  }

  public resetToken(id: number): Promise<Subscription> {
    return this.prisma.subscription.update({
      where: { id },
      data: { token: crypto.randomUUID() },
    });
  }
}
