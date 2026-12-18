# Changelog

## 0.5.1 (2026-12-19)
- 新增第 11 条规则 `merge-conflict-marker`（error）：检测指令文件里未解决的 Git 合并冲突标记（`<<<<<<<` / `>>>>>>>`）。源自真实 issue `anomalyco/opencode#72470`（冲突中的 AGENTS.md 被注入会话）；代码块内示例不误报
- 测试补齐 11 条规则全覆盖

## 0.5.0 (2026-12-18)
- 新增 `--help` / `--version`（此前 `--help` 会直接扫描当前目录）
- 代码块围栏真正对所有文本类规则生效（此前只有 `duplicate-rules` 处理，文档承诺与实现不符）；`no-commands` 仍读取围栏内命令
- 新增 `.contextlintrc.json` 配置：按规则 off/改级别、忽略路径；`--config` 指定配置文件
- 新增 `--sarif`：输出 SARIF 2.1.0，可直接上传 GitHub Code Scanning
- 新增 `--fail-on error|warn|info|none` CLI 退出码阈值
- `package.json` 补全 repository/homepage/bugs/author，并用 `files` 白名单发布（npm 包不再夹带申请文档、测试与内部配置）
- 新增回归测试：围栏隔离、配置、SARIF、CLI `--help`/`--version`
- Action 改为直接运行 action 自带的 `cli.mjs`（不再 `npx` 拉取 npm 版本），版本随 action tag 锁定、离线可复现

## 0.4.2 (2026-12-18)
- 修复 `--recursive` 漏扫点开头目录：`.github/copilot-instructions.md` 现可被递归发现并参与 lint（此前整个 `.github/` 被跳过，与内置文件承诺不符）
- 收紧 `no-commands`：要求工具名紧跟动作形成一条可执行命令；散文中分别提到工具名与"测试"不再误判为已写命令
- 新增两条回归测试（递归发现点目录 / 假命令不通过）；修正文章中规则数（9→10）与 README 下载数据

## 0.4.1 (2026-12-16)
- 修复 `duplicate-rules` 误报：Markdown 表格行（`|---|---|`、表头、数据行）与加粗小标题不再被当成重复指令（由批量扫描 anthropics/skills 时发现）
- 测试补齐 10 条规则全覆盖：新增 `no-scope` / `too-long` 正例与反例 + Markdown 表格防误报回归测试
- 新增 `docs/RULES.md`（逐条规则手册）、`docs/BULK-SCAN-2026-12.md`（20 个高星项目实测）
- README 与 CODEX-APPLICATION 补充真实 adopter、Release、Discussion、批量扫描证据

## 0.4.0 (2026-12-16)
- **PR-aware GitHub Action**：行内注释 + PR review comment + score/added/total outputs，只卡新增问题
- 新增 baseline 基线机制：`--save-baseline` / `--diff`，问题指纹剥离行号，存量问题可豁免
- 新增 `--recursive/-r`：递归发现子目录里的指令文件，跳过 node_modules/.git/dist 等
- 定位从「一次性 CLI」升级为「持续 PR 守卫」，可直接在已有技术债的仓库接入

## 0.3.0 (2026-12-16)
- 新增 10th 规则 `conflicting-package-manager`：检测同一指令文件混用 npm/yarn/pnpm/bun 命令（源自 langflow#16689 真实缺陷）
- 单行内明确写「npm 或 yarn」视为任选，不误报
- 测试覆盖冲突命中与任选不误报

## 0.2.2 (2026-12-16)
- 对齐发布版本到 npm latest（0.2.2）
- 文档与社区证据更新：两处真实开源 issue 的可复核贡献记录

## 0.2.0 (2026-12-16)
- 新增 3 条规则：`conflicting-commit-style`（commit 风格冲突）、`duplicate-rules`（重复规则行，跳过代码块）、`emphasis-overuse`（全大写强调过多）
- 用真实开源仓库的指令文件验证并修正误报（代码块不再触发 duplicate-rules）
- 9 条规则，测试覆盖新增规则与代码块防误报

## 0.1.0 (2026-12-16)
- 首个公开版本。零依赖，Node >= 18。
- 6 条规则：conflicting-language / stale-model / vague-wording / no-commands / no-scope / too-long
- 支持 AGENTS.md / CLAUDE.md / GEMINI.md / SKILL.md / .cursorrules / copilot-instructions / CONTRIBUTING.md
- `--json` 机器可读输出 + CI 退出码
- SVG 评分徽章生成（badge.mjs）
- GitHub composite Action（action.yml）
