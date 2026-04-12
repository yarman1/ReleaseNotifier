import { defineConfig } from 'vitest/config';
import { resolve } from 'node:path';

const alias = { '@': resolve(__dirname, './src'), '@test': resolve(__dirname, './test') };

export default defineConfig({
  test: {
    projects: [
      {
        resolve: { alias },
        test: {
          name: 'unit',
          include: ['test/unit/**/*.test.ts'],
          environment: 'node',
          setupFiles: ['test/helpers/unit-setup.ts'],
        },
      },
      {
        resolve: { alias },
        test: {
          name: 'integration',
          include: ['test/integration/**/*.test.ts'],
          environment: 'node',
          sequence: { concurrent: false },
          hookTimeout: 30_000,
          envFile: '.env.test',
          setupFiles: ['test/helpers/integration-setup.ts'],
          server: {
            deps: {
              fallbackCJS: true,
            },
          },
        },
      },
    ],
  },
});
