import { fileURLToPath } from 'node:url';

import { sveltekit } from '@sveltejs/kit/vite';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import { defineConfig, normalizePath } from 'vite';

const source = normalizePath(fileURLToPath(new URL('src/', import.meta.url)));

export default defineConfig({
  plugins: [
    sveltekit({
      // svelte-package runs this over src/lib so the published .svelte files carry plain JS.
      preprocess: vitePreprocess(),
      dynamicCompileOptions({ filename }) {
        if (normalizePath(filename).startsWith(source)) {
          return { runes: true };
        }
      },
    }),
  ],
});
