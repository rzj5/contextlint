# Contributing to contextlint

Thanks for helping make agent instruction files lintable. This project is zero-dependency and small on purpose — a contribution is expected to stay that way.

## Setup

```bash
git clone https://github.com/rzj5/contextlint.git
cd contextlint
npm test          # must pass before and after your change
```

Node >= 18, no install step, no dependencies.

## Adding a lint rule

A rule is a plain function that returns `{ line, msg }` or `null`. Every new rule needs **four** updates:

1. `core.mjs` — implement the rule and register it with its severity (`error | warn | info`).
2. `test.mjs` — add a passing case, a failing case, and (for text rules) a code-fence case proving ``` blocks do not trigger it.
3. `README.md` — add one row to the rules table.
4. `CHANGELOG.md` — add an entry under a new version heading.

Rules must be deterministic, offline, and must not read anything outside the scanned file. Skip fenced code blocks for any text-matching rule to avoid false positives — see `duplicate-rules` for the reference implementation.

Severity guide:
- `error` — the instruction is self-contradictory and will cause nondeterministic agent behavior (e.g. two conflicting languages).
- `warn` — likely harmful / stale, a maintainer should look.
- `info` — hygiene / maintainability.

Scoring is `max(0, 100 - Σ(error:15, warn:8, info:3))`.

## Reporting a false positive

Open an issue with: the exact instruction-file snippet, the contextlint version, the rule id reported, and why the match is wrong. A reproducible snippet beats a description — we turn every false-positive issue into a regression test.

## Style

- Keep the CLI output compact; small screens and CI logs both matter.
- Chinese and English are both welcome in docs; code identifiers and commands stay in English.
- Do not add dependencies without discussing it first — zero-dependency is a feature.

## Commit style

Plain imperative subject lines are fine. Do not mix Conventional Commits and non-Conventional subjects in the same contribution — our own `conflicting-commit-style` rule flags that inconsistency.
