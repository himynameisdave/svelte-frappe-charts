import base from '@himynameisdave/oxlint-config/base';
import svelte from '@himynameisdave/oxlint-config/svelte';
import typeAware from '@himynameisdave/oxlint-config/type-aware';
import vitest from '@himynameisdave/oxlint-config/vitest';
import { defineConfig } from 'oxlint';

// The published code targets browsers, so the shared config's Bun preset is left out.
export default defineConfig({
  extends: [base, svelte, typeAware, vitest],
  rules: {
    // DOM nodes and events are mutable by nature. Appended to the shared config's lib allowlist,
    // which has to be restated because rule options replace rather than merge.
    'typescript/prefer-readonly-parameter-types': [
      'error',
      {
        ignoreInferredTypes: true,
        allow: [
          { from: 'lib', name: 'Date' },
          { from: 'lib', name: 'URL' },
          { from: 'lib', name: 'URLSearchParams' },
          { from: 'lib', name: 'FormData' },
          { from: 'lib', name: 'Request' },
          { from: 'lib', name: 'Response' },
          { from: 'lib', name: 'Headers' },
          { from: 'lib', name: 'RegExp' },
          { from: 'lib', name: 'Element' },
          { from: 'lib', name: 'HTMLElement' },
          { from: 'lib', name: 'Event' },
          { from: 'lib', name: 'ErrorEvent' },
        ],
      },
    ],
  },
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
  // tests/consumer imports the package by name, which only resolves after `bun run test:package`
  // has unpacked the tarball into it. That script type-checks it; linting it here would depend on
  // whether a build happened to run first.
  ignorePatterns: ['dist/**', '.svelte-kit/**', 'tests/consumer/**'],
});
