import { vi } from 'vitest';

vi.mock('../../src/lib/config', () => ({
  env: {
    DATABASE_URL: 'postgresql://test:test@localhost:5432/test',
    REDIS_URL: 'redis://localhost:6379',
    SMTP_HOST: 'smtp.example.com',
    SMTP_PORT: 587,
    SMTP_USER: 'test@example.com',
    SMTP_PASS: 'test',
    APP_URL: 'http://localhost:3000',
    API_KEY: 'test-api-key',
    LOG_LEVEL: 'silent',
    NODE_ENV: 'test',
  },
}));
