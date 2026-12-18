# Your AGENTS.md Has Never Been Linted. I Built a Tool for That.

> Every coding agent reads `AGENTS.md`, `CLAUDE.md`, or `SKILL.md`. These files decide how the agent behaves — yet they almost never get any static checking. I wrote contextlint to fill that gap.

## A problem that happens daily, that nobody checks

If you work with AI coding agents, you have seen this:

- An `AGENTS.md` that says both "respond in Chinese" and "respond in English" — so the agent picks one at random each session, and you only find out by reading the output.
- A file still naming `gpt-3.5` or `claude-2` — the agent plans around those stale capability assumptions and behaves strangely conservatively or aggressively.
- Wall-to-wall "where appropriate", "try to", "as needed" — unfalsifiable, which means equivalent to not writing them. The agent guesses; when it guesses wrong, you get a rework cycle.
- No build or test command — the agent cannot self-check, so it hands you an unverified PR and you go back and forth.

These are not mysteries. They are **deterministic text-level defects**. And text defects should have a linter.

Here is the odd part: we lint code with ESLint, Prettier, Ruff; we validate config against schemas; but the agent's *constitution* — the highest-priority instructions that decide how it works — gets zero tooling. It is hand-maintained free text, reviewed by eye.

## contextlint: an ESLint for instruction files

contextlint is a zero-dependency, fully local CLI. One command scans the instruction files in a project:

```bash
npx @rzj5/contextlint .
```

It does not modify files, upload anything, or require configuration. Eleven rules cover real failure modes:

| Rule | Severity | Catches |
|---|---|---|
| `conflicting-language` | error | Chinese and English both required |
| `conflicting-commit-style` | warn | Conventional Commits mixed with plain imperative |
| `stale-model` | warn | stale names like `gpt-3.5`, `claude-2` |
| `vague-wording` | warn | unfalsifiable wording: "as appropriate", "try to" |
| `duplicate-rules` | warn | duplicated rule lines (fenced code excluded) |
| `no-commands` | warn | no build/test command |
| `emphasis-overuse` | info | too many CRITICAL/NEVER/MUST all-caps |
| `no-scope` | info | agent's writable paths not declared |
| `too-long` | info | over 400 lines (most harnesses truncate) |
| `conflicting-package-manager` | warn | npm/yarn/pnpm mixed in one file |
| `merge-conflict-marker` | error | unresolved Git conflict markers (`<<<<<<<` / `>>>>>>>`) |

Score is `100 - Σ(error:15, warn:8, info:3)`, floored at 0. `--json` is machine-readable and the exit code drops straight into CI.

## Running it on real open-source repos

A tool is only as good as what it says about real files. I scanned two public repos.

**`teamvibeai/poller-brain`'s `CLAUDE.md`** scored 81/100 (B). It caught:

- 10 all-caps emphasis markers (3×CRITICAL, 5×NEVER, 1×MUST, 1×ALWAYS) — exactly matching that project's own fact-check, which is a good sign the detection is accurate.
- A classic vague phrase: "when needed" — needed according to whom? The agent has to guess.

I contributed this reproducible scan to the project's issue #750, where maintainers were doing exactly that audit.

**`Fission-AI/OpenSpec`'s 13 `SKILL.md` files** (3,026 lines):

- The longest, `openspec-onboard/SKILL.md`, is 525 lines — past the context budget of most harnesses, so the rules at the bottom never reach the agent.
- 4 verbatim duplicated rule lines (`archive-change` has two duplicated pairs; `onboard` and `verify-change` one each) — duplication dilutes attention and makes "which rule wins" ambiguous.
- 5 vague phrases and 12 all-caps emphasis markers.

That repo happened to have an open issue about simplifying the SKILL.md files one at a time — my scan handed the maintainer a concrete to-do list.

The point: instruction-file defects are not theoretical. They are widespread, hard to spot by eye, and trivial for a tool to surface.

## Why now

`AGENTS.md` / `SKILL.md` are the fastest-growing developer convention of 2025–2026. Claude Code, Codex CLI, and Cursor all read them; `anthropics/skills` has passed 200k stars. But the ecosystem has **no** linter for these files.

That is an obvious infrastructure gap. contextlint's idea is simple: bring the most battle-tested trick in software engineering — static checking — to AI agent instruction files.

## Usage

```bash
npx @rzj5/contextlint .                    # scan the current project
npx @rzj5/contextlint . --json > report.json   # machine-readable, for CI
node badge.mjs report.json > contextlint-badge.svg   # README badge
```

The project dogfoods itself (its own `AGENTS.md` scores 100/100 A) and ships a ready GitHub Actions workflow template.

- GitHub: https://github.com/rzj5/contextlint
- npm: https://www.npmjs.com/package/@rzj5/contextlint
- License: MIT

Try it, and please open issues — especially **false positives**. Every false-positive report becomes a regression test.
