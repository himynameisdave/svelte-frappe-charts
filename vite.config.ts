import { fileURLToPath } from 'node:url';

import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig, normalizePath } from 'vite';

const source = normalizePath(fileURLToPath(new URL('src/', import.meta.url)));

export default defineConfig({
  plugins: [
    sveltekit({
      dynamicCompileOptions({ filename }) {
        if (normalizePath(filename).startsWith(source)) {
          return { runes: true };
        }
      },
    }),
  ],
});
