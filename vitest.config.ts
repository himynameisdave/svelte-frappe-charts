import { playwright } from '@vitest/browser-playwright';
import { defineConfig, mergeConfig } from 'vitest/config';

import viteConfig from './vite.config.ts';

// Set this to run the browser project against a Chromium that Playwright did not download itself,
// e.g. in a sandbox with a pre-installed browser. Unset, Playwright uses its own build.
const executablePath = process.env.CHROMIUM_EXECUTABLE_PATH;

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      projects: [
        {
          extends: true,
          test: {
            name: 'node',
            environment: 'node',
            include: ['src/**/*.test.ts'],
            exclude: ['src/**/*.svelte.test.ts'],
          },
        },
        {
          extends: true,
          // frappe-charts measures real SVG text and layout, which jsdom and happy-dom cannot do.
          test: {
            name: 'browser',
            include: ['src/**/*.svelte.test.ts'],
            browser: {
              enabled: true,
              headless: true,
              provider: playwright({ launchOptions: executablePath ? { executablePath } : {} }),
              instances: [{ browser: 'chromium' }],
              screenshotFailures: false,
            },
          },
        },
      ],
    },
  }),
);
