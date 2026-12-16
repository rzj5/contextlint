# 5 分钟接入 contextlint

面向维护者：复制 → 粘贴 → 提交。不先全改完存量问题也能接入。

## 第 1 步（30 秒）：本地试跑，先看值不值

```bash
npx -y @rzj5/contextlint@latest . --recursive
```

输出每个指令文件的评分与问题清单。零依赖、纯本地、不上传任何文件。

## 第 2 步（2 分钟）：冻结存量基线

```bash
npx -y @rzj5/contextlint@latest . --recursive \
  --save-baseline .contextlint-baseline.json
```

基线剥离行号，行号漂移不会产生噪音。之后只卡**新引入**的问题。

## 第 3 步（2 分钟）：挂上 PR 守卫

新建 `.github/workflows/contextlint.yml`：

```yaml
name: contextlint
on: [pull_request]
permissions:
  contents: read
  pull-requests: write

jobs:
  lint:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: rzj5/contextlint@v0.4.0
        with:
          path: .
          recursive: true
          baseline: .contextlint-baseline.json
          fail-on: warn
          comment: true
```

效果：有人改 `AGENTS.md` / `CLAUDE.md` / `SKILL.md` 时，Action 在改动的**具体行**留 review comment，输出 `score / added / total` 三个值；新增 warn 及以上才让 PR 变红。存量问题不阻塞。

## 第 4 步（30 秒，可选）：挂评分徽章

```bash
npx -y @rzj5/contextlint@latest . --json > report.json
node node_modules/@rzj5/contextlint/badge.mjs report.json > contextlint-badge.svg
```

README 里加 `![contextlint](contextlint-badge.svg)`。每多一个 badge 就多一个种子。

## 参数速查

| 输入 | 默认 | 作用 |
|---|---|---|
| `path` | `.` | 扫描目录 |
| `recursive` | `true` | 递归扫子目录（跳过 node_modules/.git） |
| `baseline` | 空 | 基线文件，只报新增问题 |
| `fail-on` | `error` | `error` / `warn` / `info` 三档阻断阈值 |
| `comment` | `true` | PR 上写 review comment |

## 常见问题

- **存量问题太多？** 基线已豁免，只管新增。
- **某条规则误报？** 提 issue 附复现文件，下个版本变成回归测试。
- **不想装依赖？** `npx` 每次从 registry 拉，仓库里不需要 `package.json` 改动。

真实项目扫描结果见 [REAL-WORLD-FINDINGS.md](REAL-WORLD-FINDINGS.md)。
