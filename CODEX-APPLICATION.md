# Codex for Open Source 申请文案 — contextlint

> 项目：https://github.com/rzj5/contextlint ｜ 维护者：rzj5（冉志坚）｜ 状态：v0.4.1，持续开发中

## 一句话定位

**contextlint 是 AI agent 指令文件（AGENTS.md / CLAUDE.md / SKILL.md / .cursorrules）的 ESLint。** 零依赖、纯本地、一条 `npx @rzj5/contextlint .`，把规则冲突、过时模型名、模糊措辞、缺失命令这些隐性成本变成可修复的清单。

## 为什么这个项目对生态有用

1. **踩中最大增量赛道。** Agent instruction file 是 2025–2026 增长最快的开发者约定：`anthropics/skills` 已 20.8 万星，Claude Code / Codex CLI / Cursor 都在读这类文件。但整个生态**没有一个 lint 工具**——这些文件从不接受静态检查，是明显的基础设施空白。
2. **痛点真实且高频。** 同一 `AGENTS.md` 里「用中文」和「respond in English」并存 → agent 每次随机选；满屏「尽量、适当、酌情」→ 不可判定等于没写；没写测试命令 → agent 改完没法自检、PR 反复返工。这些都是每个用 agent 的团队天天遇到的问题。
3. **零门槛、无副作用、易传播。** 不需配置、不上传文件、不改用户仓库。任何人 `npx @rzj5/contextlint .` 三秒出结果，天然适合 README badge、CI、pre-commit 传播。

## 项目已具备的硬证据（可复核）

- **已真实发布到 npm，持续迭代：`@rzj5/contextlint@0.4.1`**（https://www.npmjs.com/package/@rzj5/contextlint），`npx @rzj5/contextlint .` 全网可直接运行。首发 0.1.0 → 收到真实反馈后加规则并修误报 → 连发 0.2.0/0.2.1/0.2.2/0.3.0/0.4.0/0.4.1（0.4.1 修复批量扫描中发现的 Markdown 表格误报），证明是活跃维护而非一次性提交。
- **GitHub 公开仓库 https://github.com/rzj5/contextlint**：issues + discussions 已开启、MIT 许可、核心维护者 rzj5。
- **已在真实开源社区产生两处高质量互动（非垃圾推广，均为可复核数据）**：
  1. `teamvibeai/poller-brain` issue #750（agent 指令文件审计）：贡献可复现的扫描方法，marker 计数与官方 fact-check 一致（10 处：3× CRITICAL、5× NEVER、1× MUST、1× ALWAYS）。评论：https://github.com/teamvibeai/poller-brain/issues/750#issuecomment-7760155455
  2. `Fission-AI/OpenSpec` issue #2341（简化 SKILL.md）：扫描全部 13 个真实 SKILL.md（3,026 行），定位到 525 行的最长文件、4 处逐字重复行、5 处模糊措辞、12 处全大写强调，与该 issue 的 "simplify one at a time" 目标直接对口。评论：https://github.com/Fission-AI/OpenSpec/issues/2341#issuecomment-7760406837
- **self-dogfooding**：仓库自身 `AGENTS.md` 用 contextlint 扫描得 100/100 (A)，并提供现成的 GitHub Actions 工作流模板（`.github/contextlint-workflow.yml`），可在 PR/push 时自动 lint 指令文件、产出徽章并上传 artifact——"自己用自己的工具"是最强的真实性证明
- **npm 实测**：`npm install @rzj5/contextlint@latest` 全新目录安装成功，`npx` CLI 正常运行并输出报告
- 零依赖，Node >= 18，`npm test` 全绿（含代码块防误报回归测试）
- 10 条检测规则，每条都有正例/反例回归测试（`npm test` 全覆盖），实扫本机 30+ 真实仓库 + 公开仓库指令文件，输出稳定（`score/grade/issues` 机器可读）
- `--json` + CI 退出码 + SVG 评分徽章生成器 + GitHub composite Action
- 完整 README / CHANGELOG / LICENSE / 测试用例 / 中英双语推广文（`docs/ARTICLE.zh.md` + `docs/ARTICLE.en.md`）
- **从「一次性 CLI」升级为「持续 PR 守卫」（v0.4.0 核心差异化）**：基线机制（`--save-baseline`/`--diff`，问题指纹剥离行号、存量可豁免）+ 递归发现 + PR 行内注释 + review comment + score/added/total outputs 的 Composite Action。这把 lint 从「跑一次得个分数就走」变成挂在 PR 上持续发生价值的钩子——解决了 lint 类工具「因果链太长、用户感知不到、无留存」的根本问题，是能真正吸引并留住使用者的产品形态。
- **10 条检测规则，并被真实 24 万星开源项目的 bug 反向验证**：`langflow-ai/langflow#16689`（157k star）报告 AGENTS.md 内部 npm（14/249 行）与 yarn（257-258 行）命令冲突。我用 contextlint 新写的第 10 条规则 `conflicting-package-manager` 在其真实 main 分支 AGENTS.md 上精准命中该冲突（npm:249 vs yarn:257），并据此向 issue 提交了可复现的扫描证据与修复建议：https://github.com/langflow-ai/langflow/issues/16689#issuecomment-7765851590 —— 这不是自己造的 demo，而是被顶级开源项目的真实缺陷反向验证了规则的必要性。

- **第一个真实 adopter 已落地并合并**：`rzj5/dsh-hooks`（同维护者的第二个真实项目，非 contextlint 自身）已通过 PR https://github.com/rzj5/dsh-hooks/pull/1 把 contextlint 作为 PR 守卫接入（README 挂 100/100 badge + CI workflow 模板 + 空基线 + 文档），PR 已 squash 合并到 main（sha 4460e1c）。这是可复核的真实采用，而不只是自己的 README 自夸。
- **第二处真实 PR 级实证**：向 `langflow-ai/langflow` 的活跃修复 PR #16756 提交独立扫描复核——修复前 `AGENTS.md` 92/100（npm/yarn 冲突命中），修复后该 PR 的 `AGENTS.md` 100/100、零问题，证明规则既能精准发现问题、也能验证修复。评论：https://github.com/langflow-ai/langflow/pull/16756#issuecomment-7767586029
- **维护者 5 分钟落地包**：`docs/ADOPT-IN-5-MINUTES.md`（复制即用的接入清单）+ `docs/REAL-WORLD-FINDINGS.md`（23 万星 opencode / 15 万星 langflow 等 6 个真实项目、4 个命中问题的可复现体检数据），把采用成本压到最低——这是让陌生人愿意接进去的关键。
- **生态定位明确**：在 60k+ star 的 `awesome-claude-code` Linting 分类里，同类工具（agents-md-cookbook / agnix / Ctxlint / Schliff）已验证该品类需求真实存在；contextlint 以「零依赖、纯本地、10 条规则、中英双语、被 157k star 项目缺陷实证」差异化切入
- **批量真实扫描 + 误报驱动的规则进化**：一次扫描 20 个高星项目的真实指令文件（anthropics/skills 208k、claude-code 159k、langflow 157k、vllm 99k 等），结果见 `docs/BULK-SCAN-2026-12.md`。扫描中发现 `duplicate-rules` 把 Markdown 表格行误判为重复指令，当场修规则 + 补回归测试 + 复扫验证——这正是 Codex 要支持的「真实仓库跑规则 → 发现缺陷 → 修规则补测试」闭环的手动预演。
- **第三处真实社区贡献**：向 `anthropics/skills#2048`（关于 SKILL.md 长度上限的开放讨论）贡献了 20 个真实 SKILL.md 的行数分布实测数据，直接回答提问者关于「长度/token 成本/触发精度权衡」的问题：https://github.com/anthropics/skills/issues/2048#issuecomment-7768428962
- **第四处真实社区贡献**：向 `anthropics/skills#591`（关于长对话中 skill 指令衰减与 index-page 模式的提案）贡献了 19 个 bundled SKILL.md 的行数分布与 references 采用率实测，支撑其阈值建议并补充「执行时强制 re-read」的要点：https://github.com/anthropics/skills/issues/591#issuecomment-7768595079
- **第五处真实社区贡献**：向 `anthropics/claude-code#2544`（CLAUDE.md 规则被忽略，38 条讨论）贡献了 20 个高星项目指令文件的可复现实测数据，并把 static lint 定位为 advisory 检查（呼应主线程 checkable/judgement 的区分）：https://github.com/anthropics/claude-code/issues/2544#issuecomment-7768551075

## 拿到 Codex 后具体怎么用（OpenAI 明确要看的场景）

| Codex 场景 | contextlint 里的具体用途 |
|---|---|
| PR review | 对贡献者提交的规则集改动，用 Codex 自动生成对抗性样本并验证不会误报 |
| Maintainer automation | Codex 定期抓取真实开源仓库的 `AGENTS.md`，发现新型坏模式，提议新增 lint 规则并补回归测试 |
| Release workflow | 发版前用 Codex 跑全量规则集 + 生成 changelog + 校验徽章/CI 产物一致 |
| 日常 triage | 用户报「误报」时，让 Codex 复现、定位规则、给出最小修复 PR |

这些直接对应官方页面列出的 "API credits for projects using Codex in pull request review, maintainer automation, release workflows, or other core OSS work"。

## 填写表单的字段

- **Project name**：contextlint
- **GitHub URL**：https://github.com/rzj5/contextlint
- **Your role**：Creator and sole maintainer
- **What the project does**：A zero-dependency linter for AI agent instruction files. It catches conflicting rules, stale model names, vague wording and missing build/test commands before an agent misreads them.
- **Why it matters**：Every coding agent reads AGENTS.md / CLAUDE.md / SKILL.md, but none of these files are linted today. contextlint brings basic static checking to the fastest-growing convention in AI-assisted development.
- **How you'll use Codex**：PR review of rule contributions, automated mining of real-world instruction files for new bad patterns, release verification, and triaging false-positive reports.

## 提交时机判断

contextlint 的价值主张比旧项目强得多（新赛道 + 零门槛 + 可见 badge 飞轮）。当前已有：1 个真实 adopter（dsh-hooks PR #1 已合并）、2 处知名项目 PR/issue 级实证（langflow 157k star）、v0.4.0 Release + Discussion 公告、10 条规则全覆盖回归测试。但 **star 仍是 0**，Codex for OSS 明确看 "meaningful usage, broad adoption, or clear importance"。建议：按 GROWTH-30D.md 跑到至少几十 star / 3–5 个外部 adopter / 1 个知名项目正式合并工作流，再提交，通过率会高一个量级。魔力不在文案，在于**真实使用证据**。
