# AGENTS.md — contextlint

本文件是 contextlint 仓库的 agent 指令。所有会话以**中文**回复。

## 项目范围
- 允许修改：`core.mjs`、`cli.mjs`、`badge.mjs`、`test.mjs`、`README.md`、`docs/**`、`package.json`
- 禁止修改：`node_modules/**`、`.tgz` 发布产物、`.git/**`
- 新增 lint 规则必须同时更新 `core.mjs`（规则）、`test.mjs`（回归测试）、`README.md`（规则表）、`CHANGELOG.md`

## 命令（改完必须自检）
- 运行测试：`npm test`，必须全部通过
- 本地扫描：`node cli.mjs <目标目录>`；机器可读加 `--json`
- 打包：`npm pack --silent`；发布：`npm publish <tgz> --access public --registry https://registry.npmjs.org`

## 规则设计约定
- 每条规则返回 `{ line, msg }`；严重级别取 `error | warn | info`
- 代码块（``` 围栏）不参与文本类规则，避免误报
- 评分公式：`100 - Σ(error:15, warn:8, info:3)`，下限 0

## 目标模型
面向当前模型（GPT-5 / Claude Opus 4.5 / Gemini 2.5+）编写规则，不写死旧模型名。
