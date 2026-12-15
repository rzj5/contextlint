# contextlint 30 天涨星与真实使用路线

目标：拿到 **真实使用证据**（star / 外部 issue / adopter），让 Codex for OSS 申请从「早期」变成「有用且被广泛采用」。

## 飞轮原理

**每多一个人用 contextlint，就多一个挂评分 badge 的仓库；每个 badge 都是一个种子。** 所以增长的重点不是发广告，而是让「用一下」的成本低到 3 秒。

## 第 1 周 · 发射（把可用性做到极致）

- [ ] 建 GitHub 仓库 `rzj5/contextlint`，push v0.1.0，开 Issues / Discussions
- [ ] 发 npm `npm publish --access public`（名字 `contextlint` 已确认可注册）
- [ ] 补 `examples/` 放 3 个 real-world 坏 `AGENTS.md` + 扫描结果截图/文本
- [ ] README 顶部放「before/after」评分对比，一眼看懂价值
- [ ] 自己先 dogfood：给 `agent-event-hooks` / `dsh-purge` 等自己维护的仓库挂上 badge

## 第 2 周 · 种草（去痛点最集中的地方）

- [ ] 写一篇短文：「你的 AGENTS.md 正在让 AI 变笨：6 个最常见的坏模式」，用 contextlint 扫描真实开源仓库的数据做例子
- [ ] 发到 Hacker News（Show HN）、Reddit r/ExperiencedDevs / r/ClaudeAI、V2EX、掘金、X
- [ ] 在 `anthropics/skills` 等热门 agent 仓库的 discussion 里，**有实质贡献地**提及（不是灌水）：指出某个 skill 文件的具体问题，给出 contextlint 的修复建议
- [ ] 找 3–5 个中文 AI 工具号/博客投稿（context-engineering 方向正热）

## 第 3 周 · 采用（从 star 变用户）

- [ ] 主动给 10 个用了 `AGENTS.md` 的知名 OSS 提 PR：只加一个 contextlint badge + CI step，不改逻辑（低阻力、易合并）
- [ ] 收集第一批真实 issue：问用户「哪个规则误报了 / 还想抓什么」
- [ ] 按用户反馈新增 2–3 条规则（例如：`model-in-prompt` / `conflicting-tool-policy`），每次发版都写 CHANGELOG
- [ ] 争取 1–2 条 testimonial（附链接）

## 第 4 周 · 证据（为申请攒材料）

- [ ] 统计：star 数、外部 issue 数、被多少仓库的 CI 引用（`npx @rzj5/contextlint` 的 GitHub code search）
- [ ] 整理 adopter 列表（哪怕 1–2 个真实仓库也远胜于 0）
- [ ] 把这些数据填进 CODEX-APPLICATION.md 第「硬证据」节，再提交表单

## 每天 10 分钟的机械动作

1. 搜 GitHub code `"AGENTS.md" language:markdown`，找新项目，用 contextlint 扫一下
2. 发现真问题 → 截图 + 礼貌留言 + 建议修复（这是最有说服力的种草）
3. 把有价值的发现整理成一条 X / 微博帖

## 判断成功的标准

| 指标 | 拿到 Codex 的及格线（务实版） |
|---|---|
| GitHub stars | ≥ 50（越高越好，但真实第一） |
| 外部 issue / discussion | ≥ 3 |
| 真实 adopter 仓库 | ≥ 1（哪怕小仓库，有 CI 引用即可） |
| npm 周下载 | ≥ 100 |

**别刷星。** OpenAI 会核验 GitHub 账号与仓库，虚假数据直接拒。几十个真实的、带使用痕迹的 star，价值远超几千个空号。
