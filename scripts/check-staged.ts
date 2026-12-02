#!/usr/bin/env bun
/**
 * Pre-commit "garbage blocker". Hard-fails a commit when a staged file contains
 * something that should never land in history. Runs as the final lint-staged
 * step. Blockers:
 *
 * - Test focus/skip: `.only(` / `.skip(` in *.spec.ts / *.test.ts (or .js)
 * - `debugger` statements
 * - Git conflict markers (<<<<<<<, =======, >>>>>>>)
 * - `console.log` outside scripts/** and tests/**
 * - Lint disable directives without a `-- <reason>` description
 * - Any staged .env* file
 *
 * File list: lint-staged passes staged filenames as argv. When invoked with no
 * args (e.g. by hand) it reads the staged list itself, so `bun scripts/check-staged.ts`
 * works standalone too.
 */
import { readFileSync, statSync } from 'node:fs';
import { relative } from 'node:path';

import { parse as parseSvelte } from 'svelte/compiler';
import { parseSync } from 'vite';

type Violation = { file: string; line: number; message: string };
type Span = { start: number; end: number };

const CWD = process.cwd();

const CONSOLE_ALLOWED = [/^scripts\//u, /^tests\//u];

const CODE_EXT = /\.(?:[cm]?[jt]s|[jt]sx|svelte)$/u;
const TEST_FILE = /\.(?:spec|test)\.(?:ts|tsx|js|jsx|mjs|cjs)$/u;
const ENV_FILE = /^\.env(?:$|\.)/u;
const LINT_DISABLE = /^\s*(?:oxlint|eslint)-disable(?:-next-line|-line)?(?=\s|$)/u;

function stagedFiles(): string[] {
  const args = process.argv.slice(2);
  if (args.length > 0) {
    // `relative()` returns `''` (falsy, not nullish) when `f === CWD`; `||` is the correct
    // fallback here — `??` would not catch that case.
    return args.map((f) => relative(CWD, f) || f);
  }
  const result = Bun.spawnSync(['git', 'diff', '--cached', '--name-only', '--diff-filter=ACM']);
  if (!result.success) {
    throw new Error(`git diff --cached failed: ${result.stderr.toString()}`);
  }
  return result.stdout.toString().split('\n').filter(Boolean);
}

function readText(file: string): string | null {
  try {
    if (!statSync(file).isFile()) {
      return null;
    }
    return readFileSync(file, 'utf8');
  } catch {
    return null;
  }
}

function basename(file: string): string {
  return file.split('/').pop() ?? file;
}

function lintDisableViolations(file: string, text: string): Violation[] {
  const isSvelte = file.endsWith('.svelte');
  const filename = isSvelte ? `${file}.ts` : file;
  let sources: Span[] = [{ start: 0, end: text.length }];
  if (isSvelte) {
    const { instance, module } = parseSvelte(text, { modern: true });
    // Svelte's parser adds character offsets to the ESTree `Program`, which the ESTree types omit.
    sources = [instance, module].flatMap((script) => (script ? [script.content as unknown as Span] : []));
  }

  const missingReasons: Violation[] = [];
  for (const { start, end } of sources) {
    const { comments } = parseSync(filename, text.slice(start, end));
    for (const comment of comments) {
      if (!LINT_DISABLE.test(comment.value)) {
        continue;
      }
      const reason = comment.value
        .split(/\s--+\s/u, 2)[1]
        ?.replaceAll(/^\s*\*/gmu, '')
        .trim();
      if (!reason) {
        missingReasons.push({
          file,
          line: text.slice(0, start + comment.start).split('\n').length,
          message: 'lint disable directive needs `-- <reason>` explaining why the exception is necessary',
        });
      }
    }
  }
  return missingReasons;
}

const violations: Violation[] = [];

for (const rawFile of stagedFiles()) {
  const file = rawFile.replaceAll('\\', '/');
  const base = basename(file);

  if (ENV_FILE.test(base)) {
    violations.push({
      file,
      line: 0,
      message: `staged env file "${base}" — this library has no env files to commit`,
    });
    continue;
  }

  const text = readText(rawFile);
  if (text === null) {
    continue;
  }
  const lines = text.split('\n');
  const isCode = CODE_EXT.test(file);
  const isTest = TEST_FILE.test(file);
  const consoleAllowed = CONSOLE_ALLOWED.some((re) => re.test(file));

  if (isCode && text.includes('lint-disable')) {
    violations.push(...lintDisableViolations(file, text));
  }

  for (const [i, line] of lines.entries()) {
    const n = i + 1;

    if (/^<{7}(?:\s|$)/u.test(line) || /^={7}$/u.test(line) || /^>{7}(?:\s|$)/u.test(line)) {
      violations.push({ file, line: n, message: 'git conflict marker' });
    }

    if (isCode) {
      if (/(?:^|[\s;{}])debugger\s*(?:;|$)/u.test(line)) {
        violations.push({ file, line: n, message: '`debugger` statement' });
      }
      if (!consoleAllowed && /\bconsole\.log\s*\(/u.test(line)) {
        violations.push({
          file,
          line: n,
          message: 'console.log (only allowed in scripts/** and tests/**)',
        });
      }
    }

    if (isTest && /\.(?:only|skip)\s*\(/u.test(line)) {
      violations.push({ file, line: n, message: 'focused/skipped test (.only / .skip)' });
    }
  }
}

if (violations.length > 0) {
  console.error('\n✗ check-staged: commit blocked\n');
  for (const v of violations) {
    const where = v.line > 0 ? `${v.file}:${v.line}` : v.file;
    console.error(`  ${where}\n      ${v.message}`);
  }
  console.error('\nFix the above (or, in a real emergency, `git commit --no-verify`).\n');
  process.exit(1);
}
