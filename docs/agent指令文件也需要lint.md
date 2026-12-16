# 你的 AGENTS.md 有 bug，只是你看不见

每个 coding agent 都会读一个叫 `AGENTS.md`、`CLAUDE.md`、`.cursorrules` 或 `SKILL.md` 的文件。它是 agent 每次任务都遵守的"宪法"。但几乎没人检查它。

我们 lint 代码、lint 配置、lint CI。可决定 agent 如何写这一切的那个文件，却从不测试就上线。

## 三个藏在眼皮底下的 bug

**1. 指令自相矛盾。** 一行写"始终用中文回答"，另一行写"respond in English"。你的 agent 每次会话随机选一个。输出忽好忽坏，其实是指令明确要求它"随机"。

**2. 模型名过时。** 给 `gpt-3.5` / `claude-2` 写的规则还留着"这个模型做不到 X"。agent 按两年前的能力假设干活，悄悄掉性能。

**3. 规则模糊。** "适当处理错误""重构时酌情优化""按需改进"。没有一条可判定。对 agent 来说，不可验证的规则等于没写。

## contextlint：给 agent 指令文件做 ESLint

一条命令，零依赖，不上传任何文件，全本地运行：

```bash
npx @rzj5/contextlint .
```

抓 6 类问题：

| 规则 | 级别 | 抓什么 |
|---|---|---|
| `conflicting-language` | error | 同时要求中文和英文 |
| `stale-model` | warn | `gpt-3.5` / `claude-2` 等过时模型名 |
| `vague-wording` | warn | 「适当」「尽量」「as appropriate」 |
| `no-commands` | warn | 没写构建/测试命令 |
| `no-scope` | info | 没说清 agent 能改哪些路径 |
| `too-long` | info | 超过 400 行（多数 harness 会截断） |

输出 100 分制评分 + 可修复清单。CI 用机器可读：

```bash
npx @rzj5/contextlint . --json   # error 级问题退出码 1
```

## 为什么这件事比看起来重要

agent 指令文件是 AI 辅助开发里增长最快的约定：`anthropics/skills` 已破 20 万星，Claude Code / Codex CLI / Cursor 都读这类文件。可整个生态没有一个静态检查器——这是工具链里真实的空白。

坏指令不会大声报错，它只是让你的 agent 每次都"稍微错一点"，而且很难追溯回 markdown 里的某一行。

## 试一下

- npm：https://www.npmjs.com/package/@rzj5/contextlint
- GitHub：https://github.com/rzj5/contextlint

跑一下你的仓库。如果它发现了问题，那你就在 agent 踩坑之前先修好了一个 bug。

MIT 许可，作者 rzj5。
