import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vite';

// Builds the precompiled bundle for toolchains that cannot compile `.svelte` files from
// node_modules. Svelte compiles a component differently for the browser and for server rendering,
// so this runs twice: plain for `dist/compiled/client.js`, with `--ssr` for `dist/compiled/server.js`.
// svelte-package has to run first, because it empties `dist`.
export default defineConfig(({ isSsrBuild }) => ({
  plugins: [svelte({ configFile: false, compilerOptions: { runes: true } })],
  build: {
    outDir: 'dist/compiled',
    emptyOutDir: false,
    minify: false,
    sourcemap: true,
    ssr: isSsrBuild,
    lib: {
      entry: 'src/lib/index.ts',
      formats: ['es'],
      fileName: () => (isSsrBuild ? 'server.js' : 'client.js'),
    },
    rolldownOptions: {
      // Consumers bring their own Svelte runtime; frappe-charts is a regular dependency.
      external: [/^svelte(?:\/|$)/u, 'frappe-charts'],
      // An SSR build names its output after the entry instead of asking `lib.fileName`.
      output: { entryFileNames: isSsrBuild ? 'server.js' : 'client.js' },
    },
  },
}));
