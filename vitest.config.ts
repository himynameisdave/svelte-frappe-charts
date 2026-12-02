import { playwright } from '@vitest/browser-playwright';
import { defineConfig, mergeConfig } from 'vitest/config';

import viteConfig from './vite.config.ts';

// Set this to run the browser project against a Chromium that Playwright did not download itself,
// e.g. in a sandbox with a pre-installed browser. Unset, Playwright uses its own build.
const executablePath = process.env.CHROMIUM_EXECUTABLE_PATH;

const browser = {
  enabled: true,
  headless: true,
  provider: playwright({ launchOptions: executablePath ? { executablePath } : {} }),
  instances: [{ browser: 'chromium' as const }],
  screenshotFailures: false,
};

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
            browser,
          },
        },
        {
          extends: true,
          // The built bundle, not the source. `bun run test:package` runs this after a build.
          test: {
            name: 'compiled',
            include: ['tests/compiled/**/*.svelte.test.ts'],
            browser,
          },
        },
      ],
    },
  }),
);
