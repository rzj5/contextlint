# 你的 AGENTS.md 从没被 lint 过——我写了个工具

> 每个 coding agent 都会读 `AGENTS.md` / `CLAUDE.md` / `SKILL.md`。这些文件决定了 agent 的行为，却几乎从不接受任何静态检查。我写了 contextlint 来补上这个空缺。

## 一个天天发生、没人管的问题

用 AI coding agent 的团队大概都遇到过这些事：

- `AGENTS.md` 里同时写着「用中文回答」和「respond in English」——于是 agent 每次会话随机挑一种，你不检查输出根本不知道它这次选了哪个。
- 文件里还写着 `gpt-3.5`、`claude-2`——agent 按这些过时模型的"能力假设"来做事，行为莫名其妙地保守或激进。
- 满屏「尽量」「适当」「酌情处理」「as appropriate」——这些词不可判定，等于没写。agent 只能猜，猜错了就返工。
- 没写测试命令——agent 改完代码没法自检，只能把没验证的 PR 丢给你，来回几轮。

这些不是玄学，是**文本层面的确定性缺陷**。既然是文本缺陷，就该有 linter。

但我们这个行业有个奇怪的现象：代码有 ESLint、Prettier、Ruff；配置有 schema 校验；唯独 agent 的"宪法文件"——那些决定它怎么干活的最高指令——没有任何工具检查。它们是纯手工维护的自由文本，靠人肉 review。

## contextlint：指令文件的 ESLint

contextlint 是一个零依赖、纯本地的命令行工具。一条命令扫完项目里的指令文件：

```bash
npx @rzj5/contextlint .
```

它不改你的文件、不上传任何内容、不需要配置。11 条规则覆盖几类真实缺陷：

| 规则 | 级别 | 抓什么 |
|---|---|---|
| `conflicting-language` | error | 同时要求中文和英文 |
| `conflicting-commit-style` | warn | Conventional Commits 与普通祈使句并存 |
| `stale-model` | warn | `gpt-3.5` / `claude-2` 等过时模型名 |
| `vague-wording` | warn | 「尽量」「适当」「as appropriate」等不可判定措辞 |
| `duplicate-rules` | warn | 文件内重复的规则行（代码块不算） |
| `no-commands` | warn | 没有构建/测试命令 |
| `emphasis-overuse` | info | 过多 CRITICAL/NEVER/MUST 全大写强调 |
| `no-scope` | info | 没说明 agent 能改哪些路径 |
| `too-long` | info | 超过 400 行（多数 harness 会截断） |
| `conflicting-package-manager` | warn | 同一文件混用 npm/yarn/pnpm 命令 |
| `merge-conflict-marker` | error | 未解决的 Git 合并冲突标记（`<<<<<<<` / `>>>>>>>`） |

评分是 `100 - Σ(error:15, warn:8, info:3)`，下限 0。`--json` 输出机器可读，退出码可直接接 CI。

## 拿真实开源仓库开刀

工具好不好，看它在真实文件上能不能说出有用的话。我扫了两个公开仓库。

**`teamvibeai/poller-brain` 的 `CLAUDE.md`**：contextlint 给出 81/100（B），抓到几类问题：

- 10 处全大写强调（3×CRITICAL、5×NEVER、1×MUST、1×ALWAYS）——这个数字和该项目自己的官方 fact-check 完全一致，说明检测是准的。
- 一条典型模糊措辞："when needed"——什么时候算 needed？agent 只能自己猜。

我把这份可复现的扫描方法贡献到了该项目 issue #750，与维护者的审计需求直接对口。

**`Fission-AI/OpenSpec` 的 13 个 `SKILL.md`**（共 3,026 行）：

- 最长的 `openspec-onboard/SKILL.md` 有 525 行——按多数 harness 的上下文预算，这个长度会被截断，后面的规则 agent 根本读不到。
- 4 处逐字重复的规则行（`archive-change` 里两组行各重复一次、`onboard` 和 `verify-change` 各一处）——重复规则会稀释注意力，也会让"到底哪条算数"变得含糊。
- 5 处模糊措辞、12 处全大写强调。

这个仓库当时正好有个 issue 在讨论"逐个简化 SKILL.md"，我的扫描结果直接给了维护者一份待办清单。

这两个案例说明一件事：**指令文件的缺陷不是理论问题，是普遍存在、肉眼难查、工具一扫就出来的真问题。**

## 为什么是现在

`AGENTS.md` / `SKILL.md` 是 2025–2026 增长最快的开发者约定。Claude Code、Codex CLI、Cursor 都在读这类文件，`anthropics/skills` 已经二十多万星。但生态里**没有**针对这些文件的 lint 工具。

这是一个明显的基础设施空白。contextlint 想做的很朴素：把软件工程里最成熟的一招——静态检查——带到 AI agent 的指令文件上。

## 用法

```bash
# 扫描当前项目
npx @rzj5/contextlint .

# 机器可读，接 CI / pre-commit
npx @rzj5/contextlint . --json > report.json

# 生成评分徽章塞进 README
node badge.mjs report.json > contextlint-badge.svg
```

仓库自身也用 contextlint dogfood（自己的 `AGENTS.md` 得 100/100 A），并提供现成的 GitHub Actions 工作流模板。

- GitHub：https://github.com/rzj5/contextlint
- npm：https://www.npmjs.com/package/@rzj5/contextlint
- 许可：MIT

欢迎试跑、提 issue，尤其是**误报**——每一个误报报告都会变成一个回归测试。
