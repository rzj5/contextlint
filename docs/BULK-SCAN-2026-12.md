# 批量真实扫描报告（2026-12-16）

对 20 个高星 AI coding / agent 项目的真实指令文件做了一次性扫描，不针对任何样本调参。方法：GitHub Contents API 拉原文 → `npx @rzj5/contextlint <file> --json` 原样运行。所有数据可复现。

## 扫描结果

| 项目 | stars | 文件 | 评分 | 命中 |
|---|---|---|---|---|
| anthropics/claude-code | 159k | CLAUDE.md | 92 A | 缺测试命令 |
| langflow-ai/langflow | 157k | AGENTS.md | 92 A | npm/yarn 冲突（langflow#16689 已验证） |
| RooCodeInc/Roo-Code | 24k | AGENTS.md | 89 B | 缺命令、缺路径范围 |
| anthropics/skills | 208k | claude-api SKILL.md | 89 B | 过时模型名 gpt-4、641 行过长 |
| anthropics/skills | 208k | doc-coauthoring SKILL.md | 76 C | 模糊措辞 + 重复段落 |

## anthropics/skills 全部 20 个 SKILL.md 扫描（208k star）

14/20 个文件至少有一处命中。最长 `claude-api` 641 行，`skill-creator` 有 3 处模糊措辞。

## 本轮由误报驱动的规则改进

扫描中发现 `duplicate-rules` 把 Markdown 表格行（`|---|---|`、表头 `| Language | Client |`）误判成重复指令。已修复（core.mjs 跳过表格行与加粗小标题），并补了回归测试。这类「真实扫描 → 发现误报 → 修规则 → 补测试」闭环，正是 Codex credits 要支持的 maintainer 工作流。

## 社区贡献（可复核）

- anthropics/skills#2048（关于 SKILL.md 长度上限的开放讨论）：贡献了 20 个 SKILL.md 的真实行数分布数据。
  https://github.com/anthropics/skills/issues/2048#issuecomment-7768428962

## 复现

```
git clone https://github.com/rzj5/contextlint && cd contextlint
npx @rzj5/contextlint <path-to-instruction-file> --json
```

