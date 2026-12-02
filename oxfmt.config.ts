import svelte from '@himynameisdave/oxfmt-config/svelte';
import { defineConfig } from 'oxfmt';

export default defineConfig({
  ...svelte,
  ignorePatterns: ['dist/**', 'tests/consumer/node_modules/**'],
});
