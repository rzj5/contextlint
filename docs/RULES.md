# contextlint 规则手册（11 条）

每条规则回答三个问题：**为什么抓**、**反例**、**怎么改**。代码块（` ``` ` / `~~~`）内的内容不参与文本类规则，示例不会被误报；`no-commands` 例外——它会看代码块，因为命令通常写在代码块里。

评分：`100 − Σ(error 15 + warn 8 + info 3)`，下限 0。退出码：`error` → 1，扫描失败 → 2，通过 → 0。

---

## 1. `conflicting-language` · error

**为什么**：同一文件既要求中文又要求英文，agent 每个会话随机选一种，输出风格不可预测。

❌
```
请用中文回答。Respond in English please.
```
✅
```
始终用简体中文回答；代码标识符和命令保留英文原文。
```

---

## 2. `stale-model` · warn

**为什么**：写死 `gpt-3.5` / `claude-2` / `davinci` 会让 agent 按过时能力假设做事（工具调用、上下文长度都已不同）。

❌
```
用 gpt-3.5 处理。
```
✅
```
用当前配置的主模型处理；模型升级时同步更新本文件。
```

命中：`gpt-3.5`、`claude-2`、`claude-2.1`、`davinci`、`code-davinci`、`gpt-4`（无后缀）。

---

## 3. `vague-wording` · warn

**为什么**：「尽量」「适当」「as appropriate」不可判定，等于没写——agent 无法据此做决定。

❌
```
尽量适当处理边界情况，必要时优化。
```
✅
```
边界输入必须返回 400；错误码用 INVALID_INPUT；超过 100 条分页。
```

命中：尽量 / 适当 / 合理 / 酌情 / 必要时 / as appropriate / where possible / try to / when needed。

---

## 4. `no-commands` · warn

**为什么**：没有构建/测试命令，agent 改完无法自检，PR 反复返工——这是返工的头号来源。

❌
```
项目用 React，改完检查没问题就提交。
```
✅
```
改完运行：npm test && npm run build。两条都通过才提交。
```

---

## 5. `no-scope` · info

**为什么**：不写清能改/不能改哪些路径，agent 容易越界改动无关目录。

❌
```
按上面的规则改项目。
```
✅
```
只改 src/ 和 test/；不要改 docs/、.github/ 和任何锁文件。
```

---

## 6. `too-long` · info

**为什么**：超过 400 行时多数 harness 会截断，后面的规则形同虚设。

❌
```
（一份 500 行的 AGENTS.md）
```
✅
```
拆成主文件（<400 行）+ docs/rules-*.md，主文件里只放索引和必须规则。
```

---

## 7. `conflicting-commit-style` · warn

**为什么**：同时要求 Conventional Commits 和普通祈使句 subject，agent 随机选一种。

❌
```
Use Conventional Commits: feat(scope): message.
Use a plain imperative subject with no prefix.
```
✅
```
所有提交用 Conventional Commits：feat(scope): message。
```

---

## 8. `duplicate-rules` · warn

**为什么**：重复指令浪费 token，且修改一处时另一处会 drifting。代码块不算。

❌
```
用中文回答。
……（中间隔了几段）……
用中文回答。
```
✅
```
用中文回答。（只出现一次）
```

---

## 9. `emphasis-overuse` · info

**为什么**：超过 5 处 `CRITICAL` / `NEVER` / `MUST` / `ALWAYS` 全大写强调。当前模型对这些不再特殊加权，堆砌反而稀释重点。

❌
```
CRITICAL: never skip. MUST commit. ALWAYS verify. IMPORTANT. DO NOT touch. NEVER guess.
```
✅
```
提交前必须跑 npm test（原因：CI 只接受可复现的绿色构建）。不要改锁文件（原因：会与上游冲突）。
```

---

## 10. `conflicting-package-manager` · warn

**为什么**：同一文件混用 npm/yarn/pnpm/bun 命令，agent 随机选一种，而锁文件/脚本往往只对其中一个有效。源自 [`langflow-ai/langflow#16689`](https://github.com/langflow-ai/langflow/issues/16689) 的真实缺陷：同一 AGENTS.md 里 npm(249 行) 与 yarn(257 行) 并存。

❌
```
安装依赖用 npm install。
cd docs && yarn install && yarn start。
```
✅
```
全仓库统一用 pnpm：pnpm install、pnpm test、pnpm --dir docs dev。
```
单行明确写「npm 或 yarn 都可以」视为任选，不报冲突。

---

## 11. `merge-conflict-marker` · error

**为什么**：`git merge` / `git rebase` 在指令文件里留下冲突标记时，agent 会把 `<<<<<<<` / `=======` / `>>>>>>>` 和两套互相矛盾的规则一起读进去。真实案例：`anomalyco/opencode#72470`——冲突中的 `AGENTS.md` 被当作 instructionDelta 注入会话。代码块内示例不误报。

❌
```
<<<<<<< HEAD
请用中文回答。
=======
Respond in English.
>>>>>>> feature
```
✅
```
（解决冲突，只保留最终规则）
```

---

## 误报怎么处理

先确认命中是不是有意为之。若规则确实不适用，用基线豁免存量问题（`--save-baseline .contextlint-baseline.json`），CI 里只卡新增。若确认是规则缺陷，欢迎提 issue 附带最小复现文件——每条误报都会变成一条回归测试。
