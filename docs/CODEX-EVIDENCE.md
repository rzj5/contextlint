# contextlint — Codex for OSS: verifiable evidence

This page exists so reviewers can check every claim in the application in one place.
Last verified: 2026-12-16 (all links resolved via GitHub API and npm registry).

## 1. The project

contextlint is a zero-dependency, fully local linter for AI agent instruction files
(`AGENTS.md`, `CLAUDE.md`, `SKILL.md`, `.cursorrules`, `GEMINI.md`, `CONTRIBUTING.md`,
`.github/copilot-instructions.md`).

- Repo: https://github.com/rzj5/contextlint
- npm: https://www.npmjs.com/package/@rzj5/contextlint
- Run: `npx -y @rzj5/contextlint@latest . --recursive`
- 10 rules, JSON output, CI exit codes, SVG badge, PR-aware GitHub Action (baseline diff, inline comments).

## 2. Active maintenance (verified)

| Claim | Verification |
|---|---|
| 8 published versions, 0.1.0 → 0.4.1 | `https://registry.npmjs.org/@rzj5/contextlint` returns versions: 0.0.0-stage, 0.1.0, 0.2.0–0.2.2, 0.3.0, 0.4.0, 0.4.1; dist-tag latest = 0.4.1 |
| Tests green, 10/10 rules covered | `npm test` → "contextlint test OK — all 10 rules covered" |
| Repository self-lint | `node cli.mjs . --json` → 100/100 (A), 0 issues |
| CI live and passing | https://github.com/rzj5/contextlint/actions/runs/49785091291 — conclusion: success |
| CI workflow source | https://github.com/rzj5/contextlint/blob/main/.github/workflows/contextlint.yml |
| Discussions enabled | https://github.com/rzj5/contextlint/discussions/2 |

## 3. Real defects found in major projects (verified)

| Project | Stars | Finding | Link |
|---|---:|---|---|
| langflow-ai/langflow | 157k | `AGENTS.md` mixes `npm run` (L249) and `yarn` (L257); new `conflicting-package-manager` rule hit it on the real main branch | https://github.com/langflow-ai/langflow/issues/16689#issuecomment-7765851590 |
| langflow-ai/langflow (fix PR) | 157k | Re-scan after the fix PR: 100/100, zero issues | https://github.com/langflow-ai/langflow/pull/16756#issuecomment-7767586029 |
| anomalyco/opencode | 233k | `AGENTS.md` 84/100, two undecidable `vague-wording` hits | https://github.com/rzj5/contextlint/blob/main/docs/REAL-WORLD-FINDINGS.md |
| 20-project bulk scan | up to 208k | 14/20 `SKILL.md` files in anthropics/skills had >=1 hit; findings drove a false-positive fix + regression test | https://github.com/rzj5/contextlint/blob/main/docs/BULK-SCAN-2026-12.md |

All 7 comment IDs cited in the application were checked through the GitHub Issues Comments API:
each exists, author is `rzj5`, and each body mentions contextlint.

## 4. Community contributions (verified comment IDs)

- anthropics/skills#2048 — comment 7768428962 (SKILL.md length data)
- anthropics/skills#591 — comment 7768595079 (long-context instruction decay)
- anthropics/claude-code#2544 — comment 7768551075 (CLAUDE.md rules ignored; 38-comment thread)
- Fission-AI/OpenSpec#2341 — comment 7760406837
- teamvibeai/poller-brain#750 — comment 7760155455

## 5. Honest adoption status

- The only integrated project to date is `rzj5/dsh-hooks`, via merged
  https://github.com/rzj5/dsh-hooks/pull/1 — this is **dogfooding in a companion repo by the
  same maintainer**, not a third-party adopter.
- GitHub code search finds other repositories named "contextlint", but their workflows call
  their own `run-contextlint.ts` scripts; they do **not** use `@rzj5/contextlint`. Not counted.
- GitHub stars: 0. The npm registry confirms 8 published versions; the npm download API now
  reports **1,106 downloads in the last week / last month** (2026-12-18; up from 179 on
  2026-12-17, with a single 927-download spike on 2026-12-16). Real usage exists,
  though it has not yet converted into stars or third-party GitHub integrations.
- Reported plainly because the program verifies GitHub accounts and repository activity.

## 6. Why this is important to the ecosystem

Every coding agent (Codex, Claude Code, Cursor, Cline) reads AGENTS.md / CLAUDE.md / SKILL.md.
Conflicting or vague instructions make agents behave unpredictably. This need is now independently
confirmed: Codacy launched AgentLinter (https://blog.codacy.com/introducing-agentlinter-codacy-now-scans-your-ai-agent-config-files),
and independent tools appeared in the same window — https://github.com/giacomo/agents-lint and
https://github.com/BardLaudian/ghostrules. Multiple teams converging on the same problem is
evidence of a real, under-served infrastructure gap.

contextlint's differentiation: zero dependencies, fully local, one command, PR-aware baseline
diff that fails only on newly introduced issues, and multi-format coverage in a single run.

## 7. How Codex would be used

- PR review: generate adversarial samples for new rules, check for false positives.
- Maintainer automation: mine real open-source instruction files for new bad patterns, add regression tests.
- Release workflow: full rule run, changelog, badge/CI consistency checks before publish.
- Triage: reproduce false-positive reports and prepare minimal fix PRs.

- **第三方 agent 项目缺陷实证（2026-12-18）**：`dwebagents/AgentPipe`（205 star）的 AGENTS.md 用 contextlint 扫描得 89/100，命中 `no-commands` + `no-scope` 两条真实缺陷；提交可复现 issue（含修复补丁建议）：https://github.com/dwebagents/AgentPipe/issues/2213 。这是继 langflow 之后又一个被 contextlint 检出真实问题的外部项目。
