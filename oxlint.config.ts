import base from '@himynameisdave/oxlint-config/base';
import svelte from '@himynameisdave/oxlint-config/svelte';
import typeAware from '@himynameisdave/oxlint-config/type-aware';
import vitest from '@himynameisdave/oxlint-config/vitest';
import { defineConfig } from 'oxlint';

// The published code targets browsers, so the shared config's Bun preset is left out.
export default defineConfig({
  extends: [base, svelte, typeAware, vitest],
  overrides: [
    {
      // CLI entry points (git hooks, check wrappers): console IS their user interface and
      // process.exit their exit-status contract, exactly like a shell script.
      files: ['scripts/**'],
      rules: {
        'eslint/no-console': 'off',
        'unicorn/no-process-exit': 'off',
      },
    },
  ],
  ignorePatterns: ['dist/**', '.svelte-kit/**', 'tests/consumer/node_modules/**'],
});
