# 发布文案包（Show HN / Reddit / X / V2EX / 掘金）

发布前必填/核对：
- GitHub https://github.com/rzj5/contextlint
- npm https://www.npmjs.com/package/@rzj5/contextlint
- 5 分钟接入 https://github.com/rzj5/contextlint/blob/main/docs/ADOPT-IN-5-MINUTES.md
- 真实发现 https://github.com/rzj5/contextlint/blob/main/docs/REAL-WORLD-FINDINGS.md

---

## 1. Show HN — news.ycombinator.com/submit

**Title:**
Show HN: contextlint – a linter for AGENTS.md, CLAUDE.md and SKILL.md

**Body:**
Every coding agent reads instruction files – AGENTS.md, CLAUDE.md, SKILL.md, .cursorrules. They decide how the agent behaves. Until recently, almost nobody statically checked them — Codacy's AgentLinter and a few independent tools are only now starting to.

contextlint is a zero-dependency CLI that does for these files what ESLint does for code:

```
npx -y @rzj5/contextlint@latest . --recursive
```

10 rules catch things like:
- conflicting-language: "respond in Chinese" and "respond in English" in one file → the agent picks one at random each session
- stale-model: gpt-3.5 / claude-2 capability assumptions
- vague-wording: "when needed", "as appropriate" – undecidable, so the agent guesses
- no-commands: no build/test command, so the agent can't self-check before filing a PR
- conflicting-package-manager: npm and yarn in one file (lockfile only matches one)

Real-world results – I scanned public repos:
- anomalyco/opencode (233k stars): AGENTS.md scores 84/100, two vague-wording hits
- langflow-ai/langflow (157k stars): AGENTS.md scores 92/100, npm/yarn conflict at line 249

I contributed the scan as independent verification to langflow PR #16756: before 92/100 (conflict detected), after 100/100, zero issues – the rule both finds and verifies the fix.

The part that made me keep building it was retention. v0.4.0 adds a baseline/diff mode (fingerprints strip line numbers) and a PR-aware GitHub Action that comments inline on the changed lines and only fails on NEWLY introduced issues – so a repo with messy existing docs can adopt it without cleaning everything first. I dogfood it as a PR guard in a companion project via dsh-hooks PR #1 (no third-party adopters yet — early days).

MIT, zero deps, Node >= 18, runs fully local (nothing uploaded).

Links: GitHub / npm / 5-minute adopt guide / real-world findings (above).

False-positive reports especially welcome – each one becomes a regression test.

---

## 2. Reddit r/ExperiencedDevs (and r/ClaudeAI)

**Title:**
I built a linter for AGENTS.md / CLAUDE.md – scanned real repos and found conflicts in opencode and langflow

**Body:**
We lint code, configs, even markdown – but the files that actually steer our coding agents (AGENTS.md, CLAUDE.md, SKILL.md) are free-text, hand-maintained, never checked.

I wrote contextlint (zero-dep CLI, runs local) to catch deterministic defects:
- contradictory language instructions in one file (agent picks randomly)
- stale model names (gpt-3.5, claude-2)
- vague rules ("when needed", "as appropriate")
- missing test commands
- npm/yarn mixed in one file

Scanned public repos: opencode (233k★) 84/100, langflow (157k★) 92/100 with a real npm/yarn conflict. I posted reproducible scans to their issues/PRs; the langflow fix PR went 92→100.

The bit that matters for adoption: a baseline + PR Action that only flags NEW issues and comments inline, so you don't have to clean years of messy docs first.

Repo + 5-min guide in comments. Happy to answer questions about false positives or rule design.

---

## 3. X / Twitter（短帖，两条）

**帖 1:**
I linted the AGENTS.md of 233k-star opencode and 157k-star langflow.
opencode: 84/100 (2 vague rules). langflow: 92/100 (npm+yarn conflict).
Built a zero-dep linter for agent instruction files, with a PR action that only flags new issues.
github.com/rzj5/contextlint

**帖 2:**
Your AGENTS.md is the constitution your coding agent reads – and nobody lints it.
contextlint catches conflicting language, stale models, vague rules, missing commands. 10 rules, npx, MIT.
Reproducible findings from real repos inside:
github.com/rzj5/contextlint

---

## 4. V2EX（程序员节点）

**标题：**
写了个给 AGENTS.md / CLAUDE.md 做体检的 linter，扫了 opencode 和 langflow 发现真问题

**正文：**
每个 coding agent 都会读 AGENTS.md / CLAUDE.md / SKILL.md，这些文件决定 agent 的行为，但几乎从没做过静态检查。

contextlint 是个零依赖 CLI，专门抓这些文件里的确定性缺陷：语言指令冲突、过时模型名（gpt-3.5/claude-2）、模糊措辞（"when needed"/"酌情处理"）、缺测试命令、npm/yarn 混用。

实测公开仓库：opencode（23 万 star）84 分两处模糊措辞；langflow（15 万 star）92 分 npm/yarn 冲突。我把可复现的扫描结果提到了它们的 issue/PR，langflow 修复 PR 从 92 分变 100 分。

v0.4.0 加了基线和 PR Action：只报新增问题、在改动行内留言，存量乱文档也能直接接入。

`npx -y @rzj5/contextlint@latest . --recursive`

GitHub: https://github.com/rzj5/contextlint
5 分钟接入: https://github.com/rzj5/contextlint/blob/main/docs/ADOPT-IN-5-MINUTES.md

---

## 5. 掘金（context-engineering 方向）

**标题：**
你的 AGENTS.md 从没被 lint 过——我写了个工具，扫真实开源仓库抓到一堆问题

**正文：**
（沿用 docs/ARTICLE.zh.md 全文，发布前把规则表从 9 条更新为 10 条，补上 conflicting-package-manager，并在末尾加"真实发现"链接与 5 分钟接入链接。）
