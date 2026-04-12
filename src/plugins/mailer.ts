import fp from 'fastify-plugin';
import nodemailer from 'nodemailer';
import type { FastifyPluginAsync } from 'fastify';
import type { SendMailOptions, Transporter } from 'nodemailer';
import { env } from '../lib/config.js';

const mailerPlugin: FastifyPluginAsync = async (fastify, opts) => {
  const transporter: Transporter = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT || 587,
    secure: false,
    auth: {
      user: env.SMTP_USER,
      pass: env.SMTP_PASS,
    },
  });

  const { testing } = opts as { testing?: boolean };

  if (!testing) {
    await transporter.verify();
  }

  fastify.decorate('mailer', {
    sendMail: async (options: SendMailOptions): Promise<void> => {
      await transporter.sendMail({
        from: `"release-notifier" <${env.SMTP_USER}>`,
        ...options,
      });
    },
  });
};

export default fp(mailerPlugin, { name: 'mailer' });
