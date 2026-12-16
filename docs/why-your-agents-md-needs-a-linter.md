# Your AGENTS.md Has a Bug. You Just Can't See It.

Every coding agent reads a file named `AGENTS.md`, `CLAUDE.md`, `.cursorrules`, or `SKILL.md`. It's the constitution your agent follows on every task. And almost nobody checks it.

We lint our code, our configs, our CI. But the file that decides *how the agent writes all of that*? It ships untested.

## Three bugs hiding in plain sight

**1. Contradictory instructions.** One line says "always reply in Chinese." Another says "respond in English." Your agent picks one at random each session. The output feels inconsistent, but the instructions literally told it to be.

**2. Stale model names.** A rule written for `gpt-3.5` or `claude-2` still says "this model can't do X." Your agent quietly underperforms because its instruction file is two years out of date.

**3. Vague rules.** "Handle errors appropriately." "Use judgment when refactoring." "Optimize where needed." None of these are checkable. To an agent, an unverifiable rule is no rule at all.

## contextlint is the ESLint for agent instruction files

One command, zero dependencies, nothing uploaded — it all runs locally:

```bash
npx @rzj5/contextlint .
```

It catches six classes of problem:

| Rule | Level | What it finds |
|---|---|---|
| `conflicting-language` | error | Both Chinese and English demanded |
| `stale-model` | warn | Outdated model names like `gpt-3.5`, `claude-2` |
| `vague-wording` | warn | Uncheckable phrases ("as appropriate", "尽量") |
| `no-commands` | warn | No build/test command written down |
| `no-scope` | info | Doesn't say which paths the agent may edit |
| `too-long` | info | Over 400 lines (most harnesses truncate) |

You get a score out of 100 and a concrete, fixable list. Machine-readable output for CI:

```bash
npx @rzj5/contextlint . --json   # exits 1 on error-level findings
```

## Why this matters more than it looks

Agent instruction files are the fastest-growing convention in AI-assisted development. `anthropics/skills` crossed 200k stars. Claude Code, Codex CLI, and Cursor all read these files. Yet there is no static checker for them — a genuine gap in the toolchain.

Bad instructions don't fail loudly. They just make your agent slightly wrong, every time, in ways that are hard to trace back to a line in a markdown file.

## Try it

- npm: https://www.npmjs.com/package/@rzj5/contextlint
- GitHub: https://github.com/rzj5/contextlint

Run it on your repo. If it finds something, that's a bug you just fixed before your agent tripped over it.

MIT licensed. Built by rzj5.
