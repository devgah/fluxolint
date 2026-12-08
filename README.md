# Fluxolint

Static analyzer for Power Automate flow definitions.

Fluxolint reads an exported flow JSON, walks its triggers and actions (including nested scopes/conditions/loops), and reports reliability and governance issues with concrete fixes. The core checks are deterministic — no API key, no network, no AI required.

```text
$ fluxolint scan examples/flows

examples/flows/bad-flow.json (4 actions, 1 triggers)
  ✖ error   no-hardcoded-secrets        HTTP
    Possible hardcoded secret in "HTTP" (actions.HTTP.inputs.uri).
    fix: Move the value to a secure parameter, environment variable, Key Vault, or a connection reference...

  ▲ warning missing-error-handling      HTTP
    Risky action "HTTP" (Http) has no failure or timeout handling.
    fix: Add a parallel branch or a following action configured to run after Failed, TimedOut, or Skipped...

  ℹ info    foreach-missing-concurrency  For_each
    Foreach "For_each" has no explicit concurrency setting.
    fix: Set runtimeConfiguration.concurrency.repetitions explicitly...

✔ examples/flows/good-flow.json (6 actions)

2 file(s), 10 action(s), 9 finding(s) (1 errors, 6 warnings, 2 infos)
```

## What it checks

| Rule | Severity | What it catches |
|---|---|---|
| `no-hardcoded-secrets` | error | Bearer tokens, API keys, passwords or secret-like values embedded in action inputs. |
| `missing-error-handling` | warning | Risky actions (HTTP / connector calls) with no Failed/TimedOut/Skipped path, and no protecting ancestor Scope with a catch. |
| `scope-without-catch` | warning | Top-level `Scope` (try) with no companion catch Scope. |
| `http-no-retry-policy` | info | HTTP actions without an explicit `retryPolicy`. |
| `foreach-missing-concurrency` | info | `Foreach` loops without an explicit concurrency setting. |
| `default-action-name` | warning | Actions left with generated names like `Compose_2` / `HTTP` / `For_each`. |

The rules are intentionally conservative: they prefer a clear, explainable signal over noisy guesses.

## Install / run

```bash
git clone https://github.com/devgah/fluxolint.git
cd fluxolint
npm ci
npm run build
```

Scan a file or a directory:

```bash
npx tsx src/cli.ts scan path/to/flow.json
npx tsx src/cli.ts scan path/to/flows/ --format markdown --out report.md
npx tsx src/cli.ts scan path/to/flows/ --format json
```

Options:

- `--format text|json|markdown` — output format (default: `text`)
- `--out <file>` — write the report to a file
- `--strict` — exit with code 1 on warnings too (default: errors only)

## Demo

```bash
npm run demo
```

Scans the bundled sample flows in `examples/flows/` (one intentionally problematic, one hardened).

## Use it as a library

```ts
import { scanFile, scanPath, scanDefinition } from "fluxolint";

const result = await scanFile("./flow.json");
console.log(result.findings);

const report = await scanPath("./flows");
console.log(report.totals);
```

## Flow input

Fluxolint accepts the common Power Automate export shapes:

- `{ "properties": { "definition": { ... }, "connectionReferences": { ... } } }`
- `{ "definition": { ... } }`
- a bare definition with `triggers` / `actions`

Actions are walked recursively, including nested `Scope`, `Foreach`, `If` (then/else), `Switch` cases/default, and `Until`.

## Development

```bash
npm test        # vitest
npm run typecheck
npm run build
```

## Project layout

```text
src/
  cli.ts            # CLI (scan, demo)
  parser.ts         # flow JSON loader + action walker
  scan.ts           # rule runner
  report.ts         # text/json/markdown formatters
  rules/            # one file per rule
examples/flows/     # sample flows used by the demo
tests/              # parser, rules, end-to-end scan
```

## License

MIT
