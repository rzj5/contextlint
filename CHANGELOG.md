# Changelog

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
