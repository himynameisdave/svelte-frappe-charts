#!/usr/bin/env bun
/**
 * Checks the package the way a consumer gets it: from the packed tarball, not from `src`.
 *
 * 1. The tarball holds the built files and none of the tests.
 * 2. Its declarations type-check from a consumer project (`tests/consumer`) under TypeScript 7 and TypeScript
 *    6, with `skipLibCheck` off, both from a `.ts` file and from a `.svelte` file.
 * 3. Node can import it, and the server build renders.
 * 4. The browser build draws a chart in Chromium.
 *
 * Run `bun run build` first.
 */
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dir, '..');
const CONSUMER = path.join(ROOT, 'tests', 'consumer');
// Unpacked next to the consumer, so `svelte` and `frappe-charts` still resolve from the root install.
const INSTALLED = path.join(CONSUMER, 'node_modules', 'svelte-frappe-charts');
const BIN = path.join(ROOT, 'node_modules', '.bin');

let failed = false;

function step(name: string, command: readonly string[], cwd = ROOT): string {
  const run = Bun.spawnSync([...command], { cwd, stdout: 'pipe', stderr: 'pipe' });
  const output = `${run.stdout.toString()}${run.stderr.toString()}`;
  // svelte-check can throw, print this line and still exit 0. See scripts/check.ts.
  if (run.success && !output.includes('svelte-check failed')) {
    console.log(`✓ ${name}`);
  } else {
    failed = true;
    console.error(`✗ ${name}\n${output}`);
  }
  return output;
}

function listFiles(directory: string, prefix = ''): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory()
      ? listFiles(path.join(directory, entry.name), `${prefix}${entry.name}/`)
      : [`${prefix}${entry.name}`],
  );
}

if (!existsSync(path.join(ROOT, 'dist', 'index.js'))) {
  console.error('✗ dist/ is missing. Run `bun run build` first.');
  process.exit(1);
}

const packDirectory = mkdtempSync(path.join(tmpdir(), 'svelte-frappe-charts-'));
step('pack the tarball', ['bun', 'pm', 'pack', '--destination', packDirectory, '--ignore-scripts']);
const tarball = readdirSync(packDirectory).find((file) => file.endsWith('.tgz'));
if (tarball === undefined) {
  console.error('✗ bun pm pack produced no tarball');
  process.exit(1);
}

rmSync(INSTALLED, { recursive: true, force: true });
mkdirSync(INSTALLED, { recursive: true });
step('unpack it into the consumer project', [
  'tar',
  '-xzf',
  path.join(packDirectory, tarball),
  '-C',
  INSTALLED,
  '--strip-components=1',
]);
rmSync(packDirectory, { recursive: true, force: true });

const files = listFiles(INSTALLED);
const manifest = (await Bun.file(path.join(INSTALLED, 'package.json')).json()) as {
  peerDependencies: { svelte: string };
};
const svelteRuntime = (await Bun.file(path.join(ROOT, 'node_modules', 'svelte', 'package.json')).json()) as {
  version: string;
};
if (manifest.peerDependencies.svelte !== `^${svelteRuntime.version}`) {
  failed = true;
  console.error('✗ The compiled bundle must be built and tested with the minimum supported Svelte runtime.');
}

const required = [
  'package.json',
  'README.md',
  'LICENSE',
  'dist/index.js',
  'dist/index.d.ts',
  'dist/Chart.svelte',
  'dist/Chart.svelte.d.ts',
  'dist/types.d.ts',
  'dist/compiled/client.js',
  'dist/compiled/server.js',
];
const missing = required.filter((file) => !files.includes(file));
const unwanted = files.filter((file) => /\.test\.|testUtils|^src\/|^tests\//u.test(file));
if (missing.length > 0 || unwanted.length > 0) {
  failed = true;
  console.error(`✗ tarball contents\n  missing: ${missing.join(', ')}\n  unwanted: ${unwanted.join(', ')}`);
} else {
  console.log(`✓ tarball contents (${files.length} files, no tests)`);
}

const project = ['--project', path.join(CONSUMER, 'tsconfig.json')];
const tsc7 = path.join(ROOT, 'node_modules', '@typescript', 'native', 'bin', 'tsc');
const tsc6 = path.join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc');
step('types from a .ts consumer, TypeScript 7', [tsc7, ...project]);
step('types from a .ts consumer, TypeScript 6', [tsc6, ...project]);

const svelteCheck = [
  path.join(BIN, 'svelte-check'),
  '--workspace',
  CONSUMER,
  '--tsconfig',
  path.join(CONSUMER, 'tsconfig.json'),
  '--fail-on-warnings',
];
step('types from a .svelte consumer, TypeScript 7', [...svelteCheck, '--tsgo-experimental-api']);
step('types from a .svelte consumer, TypeScript 6', svelteCheck);

const render = `
  import { render } from 'svelte/server';
  import Chart from 'svelte-frappe-charts';
  const { body } = render(Chart, { props: { data: { labels: ['a'], datasets: [{ values: [1] }] }, class: 'c' } });
  if (!body.includes('<div class="c"></div>')) throw new Error('unexpected server output: ' + body);
`;
step(
  'Node imports the server build and renders',
  ['node', '--input-type=module', '--eval', render],
  CONSUMER,
);
step(
  'Node resolves the client build under the browser condition',
  [
    'node',
    '--conditions=browser',
    '--input-type=module',
    '--eval',
    "const url = import.meta.resolve('svelte-frappe-charts'); if (!url.endsWith('/dist/compiled/client.js')) throw new Error(url);",
  ],
  CONSUMER,
);

step('the client build draws a chart in Chromium', [
  path.join(BIN, 'vitest'),
  'run',
  '--project',
  'compiled',
]);

process.exit(failed ? 1 : 0);
