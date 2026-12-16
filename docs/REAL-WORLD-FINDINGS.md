# 真实开源项目指令文件体检报告

方法：2026-12-16 通过 GitHub Contents API 拉取下列项目仓库根目录的指令文件原文，用 `@rzj5/contextlint@0.4.0` 原样扫描（`--json`），未做任何针对样本的调参。可复现命令：

```bash
npx -y @rzj5/contextlint@latest <下载的文件或目录> --json
```

## 结果总览

| 项目 | Stars | 文件 | 评分 | 问题数 |
|---|---:|---|---:|---:|
| anomalyco/opencode | 233,450 | `AGENTS.md` | 84 (B) | 2 |
| langflow-ai/langflow | 157,315 | `AGENTS.md` | 92 (A) | 1 |
| langflow-ai/langflow | 157,315 | `CLAUDE.md` | 92 (A) | 1 |
| cline/cline | 72,201 | `AGENTS.md` | 100 (A) | 0 |
| badlogic/pi-mono | 127,346 | `AGENTS.md` | 100 (A) | 0 |
| openclaw/openclaw | 396,289 | `AGENTS.md` | 100 (A) | 0 |

6 个真实文件里 4 个命中问题，包含 23 万星与 15 万星项目。

## 逐条发现

### anomalyco/opencode — `AGENTS.md` 84/100

- `vague-wording` L10：`Pass a directory after the script **when needed**` — 什么时候算 needed 不可判定。
- `vague-wording` L65：`Avoid using functions **where possible**` — 缺少可判定阈值，agent 只能猜。

两处都在"如何写 agent 行为规则"的文件里，属于典型的不可执行指令。

### langflow-ai/langflow — `AGENTS.md` 92/100

- `conflicting-package-manager`：同一文件 L249 用 `npm run`、L257 用 `yarn` — agent 会随机选一种，而锁文件/脚本通常只对其中一个有效。此前已向该项目 issue #16689 提交可复现扫描证据。

### langflow-ai/langflow — `CLAUDE.md` 92/100

- `no-commands` L1：没有写构建/测试命令 — agent 改完代码无法自检，PR 返工的主要来源。

## 结论

指令文件的缺陷不是理论问题：它们普遍存在、肉眼难查、工具一扫即出。contextlint 把这些隐性成本变成一份可修复清单；配合 PR-aware Action，能在问题**新引入时**就拦住，而不是年底审计时才发现。

接入步骤见 [ADOPT-IN-5-MINUTES.md](ADOPT-IN-5-MINUTES.md)。
