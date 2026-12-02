# AGENTS.md

Repository guidance for project context, stack conventions, and agent workflows.

---

## Part 1 — PROJECT CONTEXT

- **What it is:** `svelte-frappe-charts`, a published npm library. One Svelte 5 component, `<Chart>`,
  that wraps [frappe-charts](https://github.com/frappe/charts) v2.
- **Who it's for:** Svelte app developers who want frappe-charts as a typed, reactive component.
- **Public API:** the default export of `src/lib/index.ts` (the component) and the types in
  `src/lib/types.ts`. Props mirror frappe-charts' options 1:1 as flat props. Anything exported from
  `src/lib/index.ts` is public: changing it is a semver decision.
- **Layout:**
  - `src/lib/Chart.svelte` — the component. `src/lib/options.ts` — pure helpers it uses.
  - `src/lib/types.ts` — hand-written types for frappe-charts v2, which ships none.
  - `src/frappe-charts.d.ts` — ambient declaration for the upstream module. Internal, not published.
  - `src/routes/+page.svelte` — local playground with every chart type. Not published, not deployed.
  - `tests/types/` — compile-time fixture for the prop types. `tests/consumer/` — a consumer project
    used by `test:package`. `tests/compiled/` — browser test of the built bundle.
- **Anything unusual an agent must know:**
  - frappe-charts reads its options once, in the constructor. `data` changes go through
    `chart.update()`; any other prop change destroys and rebuilds the chart. Props are compared by
    value first (`isEqual`), so an equal object does not rebuild.
  - Three upstream bugs are worked around in the wrapper, each with a comment and a test: short
    datasets are padded with zeros (`padDatasets`), empty `yMarkers` / `yRegions` lists are left out
    (`dropEmptyGuides`), and a destroyed chart's document-level keydown and parent selection
    listeners are removed by the wrapper. Remove a workaround only when its test passes without it.
  - Upstream is plain JS with no types. When frappe-charts adds or changes an option, read
    `node_modules/frappe-charts/src/js` and update `src/lib/types.ts`, `tests/types/props.svelte`,
    the README and the playground together.

---

## Part 2 — STACK CONVENTIONS

Terse rules transcribed from how this repo actually works. Follow them exactly.

- Comments explain _why_. Put enforceable rules in a check.

### Runtime & tooling

- **Bun only.** No `npm` / `npx` / `yarn` / `pnpm`. Use `bun run <script>`, `bun install`, `bunx`.
  The single exception is the `npm publish` step in `.github/workflows/release.yml`: `bun publish`
  cannot do npm trusted publishing.
- **Prefer the Bun runtime over Node** for any script an agent writes or executes (one-off scripts,
  shebangs, child processes, CI steps) — e.g. `#!/usr/bin/env bun` over `#!/usr/bin/env node`. Only
  fall back to Node when Bun genuinely can't do the job. Vitest and the Svelte CLIs run on Node; the
  package targets **Node 22+** (`engines.node`).
- Scripts live in `package.json`. The real ones: `dev`, `build`, `check`, `lint`, `lint:fix`,
  `format`, `format:check`, `test`, `test:unit`, `test:package`.
- **Lint/format uses oxlint + oxfmt-style formatting.** `bun run lint` runs type-aware checks and
  treats warnings, including unused disables, as errors. `bun run format` / `format:check` run
  **`bun fmt`** / `bun fmt --check` — Bun's built-in formatter, which reads `oxfmt.config.ts`
  directly. lint-staged runs `bun fmt` too. It owns everything incl. `.svelte`, `.md`, `.json`.
  Never add a `fmt` script to `package.json` — `bun fmt` would run it instead of the formatter.
- **Keep the `oxfmt` devDependency.** `oxfmt.config.ts` imports `defineConfig` from it, the shared
  config peer-depends on it, and Bun uses its presence to pick oxfmt-style output.
- **Format rules come from `@himynameisdave/oxfmt-config`** (spread in `oxfmt.config.ts` — oxfmt has
  no `extends`). Project-local deltas only. Don't restate options the shared config already decides.
- **Lint rules come from `@himynameisdave/oxlint-config`** (`base`, `svelte`, `type-aware` and
  `vitest`, extended in `oxlint.config.ts`; not the `bun` preset, because the published code targets
  browsers). Don't re-enable rules the shared config decides; project-local deltas live in
  `oxlint.config.ts`, each with a comment saying why.
- A lint disable directive needs a `-- <reason>`. The pre-commit hook rejects one without it.

### TypeScript — split toolchain (TS 6 for Svelte tooling, TS 7 / tsgo for checking)

- TypeScript 7 is first class: everything is **checked** on TS 7, and the published types are tested
  against TS 7 and TS 6.
- Root `typescript` is pinned to **^6** for one reason: `svelte-kit sync` and `svelte-package`'s
  declaration emit import the TypeScript **JS compiler API**, which the Go-native TS 7 package does
  not ship. Do not bump it early; Dependabot ignores its major updates.
- Checking runs on **TS 7** via `svelte-check --tsgo-experimental-api`. TS 7 is installed under the
  npm alias `@typescript/native` (`npm:typescript@^7`) so it can sit next to TS 6 — that alias name
  is the one svelte-check looks up. Don't rename it. Type-aware lint runs Go TS via
  `oxlint-tsgolint`.
- **`check` goes through `scripts/check.ts`, not `svelte-check` directly.** svelte-check's CLI
  catches every thrown error, prints `svelte-check failed`, and **exits 0** — so a missing TS 7 alias
  is green while checking nothing. The wrapper greps stderr for that line and exits 1. Trap-test
  after any svelte-check bump: `mv node_modules/@typescript/native /tmp/x && bun run check; echo $?`
  must print `1`.
- The root tsconfig inherits `skipLibCheck: true` from SvelteKit, which hides errors inside `.d.ts`
  files. `tests/consumer/tsconfig.json` turns it off; that is where declaration errors surface.
- **Flipping root `typescript` to 7**, once Kit's and svelte-package's `peerDependencies.typescript`
  accept it: bump root `typescript`, drop the Dependabot ignore rule and the `@typescript/native`
  alias, then `bun run check && bun run build && bun run test:package`.

### SvelteKit 3, as a library

- Kit config lives in `vite.config.ts` as `sveltekit({ ... })` options. There is no `svelte.config.js`.
- The library is everything in `src/lib`. `svelte-package` copies it to `dist/`, so nothing in
  `src/lib` may import from outside it, and there are no `$lib` / `#lib` aliases: use relative
  imports with the file extension (`./types.js`).
- `src/lib` is runes mode. Use `$props`, `$derived`, `$effect` and `{@attach}`; no `export let`, no
  `$:`, no stores.
- Nothing in `src/lib` may touch `window` or `document` at import time or during server rendering.
  `src/lib/ssr.test.ts` guards this.

### Packaging

- `bun run build` = `svelte-package` (uncompiled `.svelte` + `.d.ts`, the `svelte` and `types`
  export conditions) + two `vite build -c vite.bundle.config.ts` runs (precompiled `client.js` and
  `server.js`, the `browser` and `default` conditions) + `publint --strict`.
- Pin the Svelte compiler to the minimum of the Svelte peer range. The precompiled bundle imports
  runtime internals, and `bun run test:package` checks the bundle at that minimum.
- Test files and `testUtils.ts` are copied to `dist/` but kept out of the tarball by `files` in
  `package.json`. `bun run test:package` fails if one slips in.
- Never edit `version` by hand. The Release workflow bumps it.

### Tests — Vitest

- `vitest.config.ts` defines three projects:
  - **`browser`** — `src/**/*.svelte.test.ts`, in headless Chromium through
    `@vitest/browser-playwright`. frappe-charts measures real SVG text and layout, so jsdom and
    happy-dom cannot test it. Render with `draw()` from `src/lib/testUtils.ts` and assert on the SVG
    frappe actually produced.
  - **`node`** — every other `src/**/*.test.ts`: pure helpers and server rendering.
  - **`compiled`** — `tests/compiled`, the built bundle. Only `test:package` runs it.
- `bun run test` runs `node` + `browser`. It needs Playwright's Chromium once:
  `bunx playwright install chromium`. To use another Chromium binary, set
  `CHROMIUM_EXECUTABLE_PATH`.
- Pass `animate: false` (the default in `draw()`) unless the test is about animation: frappe's timers
  make everything else slower and flakier.
- A bug report gets a test in `src/lib/regressions.svelte.test.ts`, named after the issue number.
- A type change gets a line in `tests/types/props.svelte`. Rejected cases go in its `<script>` with
  `// @ts-expect-error`: svelte-check ignores that directive in markup.
- Check that a new test can fail: break the code it covers and watch it go red.

### Commits — emoji format (NOT conventional commits)

- `{EMOJI} {short imperative}`, ≤ 72 chars. E.g. `📈 add stepped line option`.
  Multi-line body only for large changes. The commit-msg hook enforces emoji-first.

### Pull requests — never open a second PR

- Asked to rebase, fix, or update an existing PR? Push to **that PR's branch** (force-push with
  `--force-with-lease` after a rebase). **Never** open a new/duplicate PR for work that belongs to an
  existing one.
- If pushing to that branch is blocked, stop and ask — don't route around it with another branch/PR.

### Releases

- Use a classic branch protection rule that requires a PR and CI checks on `main`. Keep administrator
  bypass available for the release workflow, as in `oxlint-config`. The `RELEASE_TOKEN` Actions
  secret is a repository admin's fine-grained GitHub token with Contents read/write for this repo.
- Run **Release** (`.github/workflows/release.yml`) on `main` with `patch`, `minor` or `major`.
  It verifies the version bump, pushes the version commit and tag together using `RELEASE_TOKEN`,
  publishes to npm through trusted publishing, and creates the GitHub release. The Git push triggers
  the usual CI on `main`.
- If publishing or GitHub release creation fails, fix the cause and use **Re-run failed jobs** to
  resume with the tag from the original run.

### The self-verify loop (run before you call a change done)

```
bun run lint && bun run format:check && bun run check && bun run test && bun run build && bun run test:package
```
