#!/usr/bin/env bun
// svelte-check's CLI can report a thrown error and exit successfully. Treat that output as failure.
import path from 'node:path';

const FAILED = 'svelte-check failed';
const bin = path.join('node_modules', '.bin', 'svelte-check');
const extraArgs = process.argv.slice(2);

const run = Bun.spawnSync([bin, '--tsconfig', './tsconfig.json', '--tsgo-experimental-api', ...extraArgs], {
  stdin: 'inherit',
  stdout: 'inherit',
  stderr: 'pipe',
});
const stderr = run.stderr.toString();
process.stderr.write(stderr);

if (stderr.includes(FAILED)) {
  console.error(`\n✗ check: svelte-check threw (see above) — treating as failure.`);
  process.exit(1);
}
// A signal-killed run (e.g. OOM) reports a non-zero or missing exitCode — never a pass.
process.exit(run.success ? 0 : run.exitCode || 1);
