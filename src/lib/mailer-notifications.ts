import { env } from '../lib/config.js';
import type { SendMailOptions } from 'nodemailer';
import type { Subscription } from '../generated/prisma/client';
import { deactivationEmailHtml } from '../lib/emails/deactivation.email.js';
import { confirmationEmailHtml } from '../lib/emails/confirmation.email.js';
import { newReleaseEmailHtml } from '../lib/emails/new-release.email.js';

export async function sendDeactivationEmails(
  byEmail: Map<string, string[]>,
  sendMail: (options: SendMailOptions) => Promise<void>,
): Promise<void> {
  await Promise.all(
    [...byEmail.entries()].map(([email, repos]) =>
      sendMail({
        to: email,
        subject: 'Your GitHub subscriptions have been deactivated',
        html: deactivationEmailHtml(repos),
      }),
    ),
  );
}

export async function sendConfirmationEmail(
  subscription: Subscription,
  sendMail: (options: SendMailOptions) => Promise<void>,
): Promise<void> {
  await sendMail({
    to: subscription.email,
    subject: `Confirm your subscription to ${subscription.repo}`,
    html: confirmationEmailHtml(subscription.repo, subscription.token as string, env.APP_URL),
  });
}

export async function sendNewReleaseEmail(
  subscription: Subscription,
  tag: string,
  sendMail: (options: SendMailOptions) => Promise<void>,
): Promise<void> {
  await sendMail({
    to: subscription.email,
    subject: `New release: ${subscription.repo} ${tag}`,
    html: newReleaseEmailHtml(subscription.repo, tag, subscription.token as string, env.APP_URL),
  });
}
