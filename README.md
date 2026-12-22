# contextlint

> 给 AI agent 的指令文件做 lint：在 agent 读错之前，抓出规则冲突、过时模型名、模糊措辞、缺少命令。

[![npm version](https://img.shields.io/npm/v/%40rzj5%2Fcontextlint)](https://www.npmjs.com/package/@rzj5/contextlint)
[![license](https://img.shields.io/badge/license-MIT-blue)](LICENSE)
[![CI](https://github.com/rzj5/contextlint/actions/workflows/contextlint.yml/badge.svg)](https://github.com/rzj5/contextlint/actions/workflows/contextlint.yml)
[![npm downloads](https://img.shields.io/npm/dm/%40rzj5%2Fcontextlint)](https://www.npmjs.com/package/@rzj5/contextlint)

> 真实使用数据（2026-12-21）：npm registry 记录 **1853 次下载/周**，11 个已发布版本。数据可在 npm 官方 API 与 shields 徽章处公开核验。

**零依赖，Node >= 18。** 不上传任何文件，完全本地运行。

## 为什么

`AGENTS.md` / `CLAUDE.md` / `.cursorrules` / `SKILL.md` 是每个 coding agent 的"宪法"。但这些文件几乎从来不做静态检查：

- 同一文件里同时写着「用中文回答」和「respond in English」→ agent 每个会话随机选一种风格
- 还在写 `gpt-3.5` / `claude-2` → agent 按过时能力假设做事
- 满屏「尽量」「适当」「酌情」→ 不可判定，等于没写
- 没写测试命令 → agent 改完没法自检，PR 反复返工

**contextlint 就是这些文件的 ESLint。** 一个命令，把这些隐性成本变成可修复的清单。

## 快速开始

```bash
npx @rzj5/contextlint .                 # 扫描当前目录的指令文件
npx @rzj5/contextlint path/to/project   # 扫描指定项目
npx @rzj5/contextlint . --json          # 机器可读，接 CI / pre-commit
```

退出码：发现 `error` 级问题 → `1`；扫描失败 → `2`；通过 → `0`。

> 国内镜像（npmmirror）同步新版本有延迟。若 `npx @rzj5/contextlint .` 提示版本不存在，用官方源：`npm_config_registry=https://registry.npmjs.org npx -y @rzj5/contextlint@latest .`

### 用于 CI：只卡新增问题（PR-aware）

一次性分数很容易被忽略。contextlint 的 GitHub Action 只对新引入的问题报错、在 PR diff 的具体行内标注、并发一条 review comment——所以即使仓库里的指令文件本来就很乱，也能直接接入而不用先全改完。

```yaml
# .github/workflows/contextlint.yml
permissions:
  contents: read
  pull-requests: write   # 发 review comment 需要
jobs:
  lint:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: rzj5/contextlint@v0.5.1
        with:
          fail-on: warn
```

先冻结存量基线（行号被剥离，行号漂移不会造成噪音）：

```bash
npx @rzj5/contextlint . --recursive --save-baseline .contextlint-baseline.json
```

之后 CI 里配置 `baseline: .contextlint-baseline.json`，只有新增违规才让构建失败。

CLI 参数：`--recursive/-r` 递归扫所有指令文件；`--save-baseline <file>` 存基线；`--diff <file>` 只报新增问题；`--sarif` 输出 SARIF 2.1.0（接 GitHub Code Scanning）；`--config <file>` 指定配置；`--fail-on error|warn|info|none` 控制退出码；`--help` / `--version`。

### 配置（`.contextlintrc.json`）

放在项目根目录会自动加载；可关闭规则、改严重级别、忽略路径：

```json
{
  "rules": { "no-scope": "off", "vague-wording": "error" },
  "ignore": ["vendor/", "docs/"]
}
```

### SARIF（GitHub Code Scanning）

```bash
npx @rzj5/contextlint . --sarif > contextlint.sarif
```

→ **维护者 5 分钟接入清单**：[docs/ADOPT-IN-5-MINUTES.md](docs/ADOPT-IN-5-MINUTES.md)（复制即用）
→ **真实开源项目体检数据**：[docs/REAL-WORLD-FINDINGS.md](docs/REAL-WORLD-FINDINGS.md)（23 万星 opencode、15 万星 langflow 等实测）

## 谁在用（dogfooding）

contextlint 首先在自己的生态里 dogfood：配套项目 [`rzj5/dsh-hooks` PR #1](https://github.com/rzj5/dsh-hooks/pull/1) 已把它接成 PR 守卫（同一维护者，非第三方采用），仓库指令文件实扫 **100/100 (A)**，零问题。徽章可直接嵌进任何项目的 README：

```bash
npx @rzj5/contextlint . --json > report.json
node badge.mjs report.json > contextlint-badge.svg
```

![contextlint badge](https://img.shields.io/badge/contextlint-100%2F100%20A-2ea043)

## 检测规则

| 规则 | 级别 | 抓什么 |
|---|---|---|
| `conflicting-language` | error | 同时要求中文和英文 |
| `stale-model` | warn | `gpt-3.5` / `claude-2` / `davinci` 等过时模型名 |
| `vague-wording` | warn | 「尽量」「适当」「as appropriate」等不可判定措辞 |
| `no-commands` | warn | 没有构建/测试命令 |
| `no-scope` | info | 没有说明 agent 能改哪些路径 |
| `too-long` | info | 超过 400 行（多数 harness 会截断） |
| `conflicting-commit-style` | warn | 同时要求 Conventional Commits 和普通祈使句 |
| `duplicate-rules` | warn | 文件内重复的规则行（代码块不算） |
| `emphasis-overuse` | info | 过多全大写强调（CRITICAL/NEVER/MUST…） |
| `conflicting-package-manager` | warn | 同一文件混用 npm/yarn/pnpm 命令 |
| `merge-conflict-marker` | error | 未解决的 Git 合并冲突标记（`<<<<<<<` / `>>>>>>>`） |

每条规则的「为什么 / 反例 / 怎么改」见 [docs/RULES.md](docs/RULES.md)。

内置识别文件：`AGENTS.md`、`CLAUDE.md`、`GEMINI.md`、`SKILL.md`、`.cursorrules`、`.github/copilot-instructions.md`、`CONTRIBUTING.md`。

## 输出示例

```
contextlint — 1 个指令文件 | 评分 62/100 (C) | 4 个问题

[ERROR] 1
  AGENTS.md:2  语言指令互相冲突
      同时要求用中文和英文回答，agent 会随机选一种。明确单一语言。

[WARN] 2
  AGENTS.md:3  过时的模型名
      发现过时模型名 "gpt-3.5"，核对当前可用模型再写死。
  ...
```

## 做这个项目的理由（Codex for OSS 申请）

contextlint 本身就是一个真实的 context-engineering 工具：它消费 agent 生态每天产生的 instruction 文件，帮维护者把 PR 返工、行为漂移、token 浪费挡在提交之前。申请 Codex 后，API credits 会用于：让 Codex 自动在真实开源仓库的 `AGENTS.md` 上跑规则、给出补丁建议、维护规则集与回归样本——这正好是 OpenAI 在 Codex for OSS 里明确列出的 maintainer automation / PR review / release workflow 场景。

## 社区与发布

- Show and tell 公告：https://github.com/rzj5/contextlint/discussions/2
- v0.5.1 Release Notes（merge-conflict-marker 规则）：https://github.com/rzj5/contextlint/releases/tag/v0.5.1
- v0.5.0 Release Notes（配置/SARIF/围栏修复）：https://github.com/rzj5/contextlint/releases/tag/v0.5.0
- v0.4.1 Release Notes（含 Markdown 表格误报修复）：https://github.com/rzj5/contextlint/releases/tag/v0.4.1
- v0.4.0 Release Notes：https://github.com/rzj5/contextlint/releases/tag/v0.4.0
- 全平台发布文案（Show HN / Reddit / X / V2EX / 掘金）：[docs/LAUNCH-POSTS.md](docs/LAUNCH-POSTS.md)
- 真实项目体检数据：[docs/REAL-WORLD-FINDINGS.md](docs/REAL-WORLD-FINDINGS.md)
- Codex for OSS 可核验证据页：[docs/CODEX-EVIDENCE.md](docs/CODEX-EVIDENCE.md)

## 开发

```bash
npm test
node cli.mjs /path/to/repo
```

MIT © rzj5
