import { describe, it, expect, vi, beforeEach } from 'vitest';
import { SubscriptionService } from '../../../src/modules/subscriptions/subscription.service';
import { SubscriptionStatus } from '../../../src/generated/prisma/client';
import type { Subscription } from '../../../src/generated/prisma/client';
import * as github from '../../../src/lib/github';
import * as mailerNotifications from '../../../src/lib/mailer-notifications';
import createError from 'http-errors';

vi.mock('../../../src/lib/github');
vi.mock('../../../src/lib/mailer-notifications');

const mockRepository = {
  findByEmailAndRepo: vi.fn(),
  findByToken: vi.fn(),
  findManyActiveByEmail: vi.fn(),
  create: vi.fn(),
  resetToken: vi.fn(),
  changeSubscriptionStatus: vi.fn(),
  deactivateByRepoAndNotify: vi.fn(),
};

const mockRedis = {} as never;
const mockLogger = { error: vi.fn(), info: vi.fn(), warn: vi.fn() } as never;
const mockSendMail = vi.fn();

const makeSubscription = (overrides: Partial<Subscription> = {}): Subscription => ({
  id: 1,
  email: 'test@example.com',
  repo: 'godotengine/godot',
  token: 'test-token',
  status: SubscriptionStatus.PENDING,
  last_seen_tag: null,
  created_at: new Date(),
  updated_at: new Date(),
  ...overrides,
});

describe('SubscriptionService', () => {
  let service: SubscriptionService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new SubscriptionService(mockRepository as never, mockRedis, mockLogger, mockSendMail);
  });

  describe('requestSubscription', () => {
    it('should create a new subscription and send confirmation email', async () => {
      vi.mocked(github.checkRepoExists).mockResolvedValue(undefined);
      mockRepository.findByEmailAndRepo.mockResolvedValue(null);
      const subscription = makeSubscription();
      mockRepository.create.mockResolvedValue(subscription);

      await service.requestSubscription('test@example.com', 'godotengine/godot');

      expect(mockRepository.create).toHaveBeenCalledWith({
        email: 'test@example.com',
        repo: 'godotengine/godot',
      });
      expect(mailerNotifications.sendConfirmationEmail).toHaveBeenCalledWith(
        subscription,
        mockSendMail,
      );
    });

    it('should reset token and resend confirmation if subscription is PENDING', async () => {
      vi.mocked(github.checkRepoExists).mockResolvedValue(undefined);
      const existing = makeSubscription({ status: SubscriptionStatus.PENDING });
      const updated = makeSubscription({ token: 'new-token' });
      mockRepository.findByEmailAndRepo.mockResolvedValue(existing);
      mockRepository.resetToken.mockResolvedValue(updated);
      mockRepository.changeSubscriptionStatus.mockResolvedValue(true);

      await service.requestSubscription('test@example.com', 'godotengine/godot');

      expect(mockRepository.resetToken).toHaveBeenCalledWith(existing.id);
      expect(mockRepository.changeSubscriptionStatus).toHaveBeenCalledWith(
        existing.id,
        SubscriptionStatus.PENDING,
      );
      expect(mailerNotifications.sendConfirmationEmail).toHaveBeenCalledWith(updated, mockSendMail);
    });

    it('should throw 409 if subscription is already ACTIVE', async () => {
      vi.mocked(github.checkRepoExists).mockResolvedValue(undefined);
      mockRepository.findByEmailAndRepo.mockResolvedValue(
        makeSubscription({ status: SubscriptionStatus.ACTIVE }),
      );

      await expect(
        service.requestSubscription('test@example.com', 'godotengine/godot'),
      ).rejects.toSatisfy((err: unknown) => createError.isHttpError(err) && err.statusCode === 409);
    });

    it('should deactivate subscriptions and throw 404 if repo not found', async () => {
      vi.mocked(github.checkRepoExists).mockRejectedValue(createError.NotFound('not found'));
      const byEmail = new Map([['test@example.com', ['godotengine/godot']]]);
      mockRepository.deactivateByRepoAndNotify.mockResolvedValue(byEmail);

      await expect(
        service.requestSubscription('test@example.com', 'godotengine/godot'),
      ).rejects.toSatisfy((err: unknown) => createError.isHttpError(err) && err.statusCode === 404);

      expect(mockRepository.deactivateByRepoAndNotify).toHaveBeenCalledWith('godotengine/godot');
      expect(mailerNotifications.sendDeactivationEmails).toHaveBeenCalledWith(
        byEmail,
        mockSendMail,
      );
    });

    it('should rethrow non-404 errors from checkRepoExists', async () => {
      vi.mocked(github.checkRepoExists).mockRejectedValue(
        createError.ServiceUnavailable('GitHub unavailable'),
      );

      await expect(
        service.requestSubscription('test@example.com', 'godotengine/godot'),
      ).rejects.toSatisfy((err: unknown) => createError.isHttpError(err) && err.statusCode === 503);

      expect(mockRepository.deactivateByRepoAndNotify).not.toHaveBeenCalled();
    });
  });

  describe('confirmSubscription', () => {
    it('should confirm a PENDING subscription', async () => {
      mockRepository.findByToken.mockResolvedValue(
        makeSubscription({ status: SubscriptionStatus.PENDING }),
      );

      await service.confirmSubscription('test-token');

      expect(mockRepository.changeSubscriptionStatus).toHaveBeenCalledWith(
        1,
        SubscriptionStatus.ACTIVE,
      );
    });

    it('should be idempotent if subscription is already ACTIVE', async () => {
      mockRepository.findByToken.mockResolvedValue(
        makeSubscription({ status: SubscriptionStatus.ACTIVE }),
      );

      await service.confirmSubscription('test-token');

      expect(mockRepository.changeSubscriptionStatus).not.toHaveBeenCalled();
    });

    it('should throw 404 if token not found', async () => {
      mockRepository.findByToken.mockResolvedValue(null);

      await expect(service.confirmSubscription('bad-token')).rejects.toSatisfy(
        (err: unknown) => createError.isHttpError(err) && err.statusCode === 404,
      );
    });
  });

  describe('unsubscribe', () => {
    it('should set subscription to INACTIVE', async () => {
      mockRepository.findByToken.mockResolvedValue(
        makeSubscription({ status: SubscriptionStatus.ACTIVE }),
      );

      await service.unsubscribe('test-token');

      expect(mockRepository.changeSubscriptionStatus).toHaveBeenCalledWith(
        1,
        SubscriptionStatus.INACTIVE,
      );
    });

    it('should be idempotent if subscription is already INACTIVE', async () => {
      mockRepository.findByToken.mockResolvedValue(
        makeSubscription({ status: SubscriptionStatus.INACTIVE }),
      );

      await service.unsubscribe('test-token');

      expect(mockRepository.changeSubscriptionStatus).not.toHaveBeenCalled();
    });

    it('should throw 404 if token not found', async () => {
      mockRepository.findByToken.mockResolvedValue(null);

      await expect(service.unsubscribe('bad-token')).rejects.toSatisfy(
        (err: unknown) => createError.isHttpError(err) && err.statusCode === 404,
      );
    });
  });

  describe('getActiveSubscriptions', () => {
    it('should return mapped subscription DTOs', async () => {
      mockRepository.findManyActiveByEmail.mockResolvedValue([
        makeSubscription({ status: SubscriptionStatus.ACTIVE, last_seen_tag: 'v1.0.0' }),
      ]);

      const result = await service.getActiveSubscriptions('test@example.com');

      expect(result).toEqual([
        {
          email: 'test@example.com',
          repo: 'godotengine/godot',
          confirmed: true,
          last_seen_tag: 'v1.0.0',
        },
      ]);
    });

    it('should return empty array if no subscriptions', async () => {
      mockRepository.findManyActiveByEmail.mockResolvedValue([]);

      const result = await service.getActiveSubscriptions('test@example.com');

      expect(result).toEqual([]);
    });
  });
});
