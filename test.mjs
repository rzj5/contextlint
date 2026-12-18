import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { scan, format } from './core.mjs'

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ctxlint-'))
fs.writeFileSync(path.join(tmp, 'AGENTS.md'), `# Agent rules\n请用中文回答。Respond in English please.\n用 gpt-3.5 处理。\n尽量适当处理边界情况。\n`)
const bad = scan(tmp)
assert.ok(bad.issues.find((i) => i.rule === 'conflicting-language'), 'missed conflict')
assert.ok(bad.issues.find((i) => i.rule === 'stale-model'), 'missed stale model')
assert.ok(bad.issues.find((i) => i.rule === 'vague-wording'), 'missed vague')
assert.ok(bad.issues.find((i) => i.rule === 'no-commands'), 'missed no-commands')
assert.ok(bad.score < 60 && bad.grade === 'D', 'score too high')
assert.ok(format(bad).includes('CONFLICT') === false) // just ensure format runs
assert.ok(format(bad, true).startsWith('{'))

// new rules: conflicting commit style + emphasis overuse, no false positive on code fences
fs.writeFileSync(path.join(tmp, 'AGENTS.md'), `# Agent rules\nCRITICAL: never skip. MUST commit. ALWAYS verify. IMPORTANT. DO NOT touch. NEVER guess.\nUse Conventional Commits: feat(scope): message.\nUse a plain imperative subject with no prefix.\n测试命令：npm test。路径：只改 src/。\n`)
const styled = scan(tmp)
assert.ok(styled.issues.find((i) => i.rule === 'conflicting-commit-style'), 'missed commit-style conflict')
assert.ok(styled.issues.find((i) => i.rule === 'emphasis-overuse'), 'missed emphasis overuse')

// conflicting-package-manager: real-world langflow#16689 pattern (npm vs yarn)
fs.writeFileSync(path.join(tmp, 'AGENTS.md'), `# Agent rules\n请用中文回答。\n路径：只改 src/。\nnpm: v10.9+。安装依赖用 npm install。\ncd docs && yarn install && yarn start。\n`)
const pm = scan(tmp)
assert.ok(pm.issues.find((i) => i.rule === 'conflicting-package-manager'), 'missed package-manager conflict')
// one line explicitly offering a choice is not a conflict
fs.writeFileSync(path.join(tmp, 'AGENTS.md'), `# Agent rules\n请用中文回答。\n路径：只改 src/。\n用 npm install 或 yarn install 都可以。\n测试命令：npm test。\n`)
const pmOk = scan(tmp)
assert.equal(pmOk.issues.filter((i) => i.rule === 'conflicting-package-manager').length, 0, 'explicit choice false positive')

// baseline/diff: existing issues exempted, only newly introduced ones block
import { makeBaseline, diffReport } from './core.mjs'
fs.writeFileSync(path.join(tmp, 'AGENTS.md'), `# Agent rules\n请用中文回答。用 gpt-3.5 处理。\n路径：只改 src/。\n测试命令：npm test。\n`)
const seed = scan(tmp)
const baseline = makeBaseline(seed)
assert.ok(baseline.fingerprints.length > 0, 'baseline empty')
const ratchet = diffReport(seed, baseline)
assert.equal(ratchet.issues.length, 0, 'unchanged file should have 0 new issues')
assert.equal(ratchet.score, 100)
// introduce a new stale-model line
fs.writeFileSync(path.join(tmp, 'AGENTS.md'), `# Agent rules\n请用中文回答。用 gpt-3.5 处理。用 gpt-4o 也行。\n路径：只改 src/。\n测试命令：npm test。\n`)
const changed = diffReport(scan(tmp), baseline)
assert.equal(changed.added, 0, 'same-rule repeat should be deduped by fingerprint')
// introduce a different rule violation (conflicting package manager)
fs.writeFileSync(path.join(tmp, 'AGENTS.md'), `# Agent rules\n请用中文回答。用 gpt-3.5 处理。\n路径：只改 src/。\nnpm install 初始化。\nyarn start 启动。\n测试命令：npm test。\n`)
const changed2 = diffReport(scan(tmp), baseline)
assert.equal(changed2.added, 1, 'new rule violation should be flagged as added')
assert.ok(changed2.score < 100)
assert.ok(changed2.fixed >= 0)

// code fences must not trigger duplicate-rules
fs.writeFileSync(path.join(tmp, 'AGENTS.md'), `# Agent rules\n用中文回答。\n路径：只改 src/，不要改 test/。\n测试命令：npm test。构建：npm run build。\n\`\`\`json\n{"type": "input",}\n{"type": "input",}\n\`\`\`\n`)
const good = scan(tmp)
assert.equal(good.issues.filter((i) => i.rule === 'duplicate-rules').length, 0, 'code fence false positive')
assert.equal(good.issues.length, 0, 'clean file still had issues: ' + JSON.stringify(good.issues))
assert.equal(good.score, 100)
assert.equal(good.grade, 'A')

// markdown tables & bold headings are legitimate repeats, not duplicate rules
fs.writeFileSync(path.join(tmp, 'AGENTS.md'), `# Agent rules\n| Language | Client |\n|---|---|\n| Python | official |\n说明：用中文回答。\n路径：只改 src/。\n测试命令：npm test。\n| Language | Client |\n|---|---|\n| Go | community |\n`)
const table = scan(tmp)
assert.equal(table.issues.filter((i) => i.rule === 'duplicate-rules').length, 0, 'markdown table false positive')

// no-scope: 缺路径约束时提示，写了路径时不误报
fs.writeFileSync(path.join(tmp, 'AGENTS.md'), `# Agent rules\n请用中文回答。\n测试命令：npm test。\n`)
assert.ok(scan(tmp).issues.find((i) => i.rule === 'no-scope'), 'missed no-scope')
fs.writeFileSync(path.join(tmp, 'AGENTS.md'), `# Agent rules\n请用中文回答。\n路径：只改 src/。\n测试命令：npm test。\n`)
assert.equal(scan(tmp).issues.filter((i) => i.rule === 'no-scope').length, 0, 'no-scope false positive')

// too-long: >400 行提示会被 harness 截断
fs.writeFileSync(path.join(tmp, 'AGENTS.md'), Array(405).fill('用中文回答。').join('\n') + '\n路径：只改 src/。\n测试命令：npm test。\n')
assert.ok(scan(tmp).issues.find((i) => i.rule === 'too-long'), 'missed too-long')

// recursive: 必须发现点开头目录里的指令文件（此前 .github/ 被整体跳过）
const dotDir = path.join(tmp, '.github')
fs.mkdirSync(dotDir, { recursive: true })
fs.writeFileSync(path.join(dotDir, 'copilot-instructions.md'), '# Copilot\n请用中文回答。用 gpt-3.5 处理。\n')
const rec = scan(tmp, { recursive: true })
assert.ok(rec.files.some((f) => f.file.includes('copilot-instructions.md')), 'recursive missed .github/copilot-instructions.md')
assert.ok(rec.issues.some((i) => i.rule === 'stale-model' && i.file.includes('copilot-instructions.md')), 'recursive file not linted')
assert.ok(!rec.files.some((f) => f.file.includes('/.git/')), 'recursive should still skip .git')
fs.rmSync(dotDir, { recursive: true, force: true })

// no-commands: 散文里分别提到工具名和"测试"不算写了命令；真实命令不误报
fs.writeFileSync(path.join(tmp, 'AGENTS.md'), '# Agent rules\n路径：只改 src/。\nWe use npm for packages. Run the tests before submitting.\n')
assert.ok(scan(tmp).issues.find((i) => i.rule === 'no-commands'), 'prose with npm+tests false-passed as having a command')
fs.writeFileSync(path.join(tmp, 'AGENTS.md'), '# Agent rules\n路径：只改 src/。\n测试命令：npm test。\n')
assert.equal(scan(tmp).issues.filter((i) => i.rule === 'no-commands').length, 0, 'real command false positive')

// 代码块：文本类规则必须忽略围栏里的示例；no-commands 仍能识别围栏里的命令
fs.writeFileSync(path.join(tmp, 'AGENTS.md'), '# Agent rules\n请用中文回答。\n路径：只改 src/。\n```bash\n# example: gpt-3.5 用法\nCRITICAL NEVER MUST ALWAYS IMPORTANT DO NOT\n```\n```bash\nnpm test\n```\n')
const fenced = scan(tmp)
assert.equal(fenced.issues.filter((i) => i.rule === 'stale-model' || i.rule === 'emphasis-overuse').length, 0, 'fenced example leaked into text rules')
assert.equal(fenced.issues.filter((i) => i.rule === 'no-commands').length, 0, 'command inside fence should count')

// 配置：rules off / 级别覆盖 / ignore
fs.writeFileSync(path.join(tmp, 'AGENTS.md'), '# Agent rules\n请用中文回答。\n用 gpt-3.5 处理。\n')
fs.writeFileSync(path.join(tmp, '.contextlintrc.json'), JSON.stringify({ rules: { 'no-commands': 'off', 'no-scope': 'off', 'stale-model': 'off' } }))
const cfgd = scan(tmp)
assert.equal(cfgd.issues.filter((i) => i.rule === 'stale-model').length, 0, 'config rule off failed')
assert.equal(cfgd.score, 100, 'config off should restore score')
fs.rmSync(path.join(tmp, '.contextlintrc.json'))

// SARIF 2.1.0 输出
import { toSarif } from './core.mjs'
fs.writeFileSync(path.join(tmp, 'AGENTS.md'), '# Agent rules\n请用中文回答。用 gpt-3.5 处理。\n路径：只改 src/。\n测试命令：npm test。\n')
const sarif = JSON.parse(toSarif(scan(tmp)))
assert.equal(sarif.version, '2.1.0')
assert.ok(sarif.runs[0].results.some((r) => r.ruleId === 'stale-model'), 'sarif missing result')

// CLI: --help / --version
import { spawnSync } from 'node:child_process'
const cli = new URL('./cli.mjs', import.meta.url).pathname
const help = spawnSync(process.execPath, [cli, '--help'], { encoding: 'utf8' })
assert.equal(help.status, 0)
assert.ok(help.stdout.includes('Usage:'), '--help missing usage')
const ver = spawnSync(process.execPath, [cli, '--version'], { encoding: 'utf8' })
assert.equal(ver.status, 0)
assert.equal(ver.stdout.trim(), '0.5.1')

// merge-conflict-marker: 未解决的 Git 合并冲突标记（源自 anomalyco/opencode#72470）
fs.writeFileSync(path.join(tmp, 'AGENTS.md'), '# Agent rules\n<<<<<<< HEAD\n请用中文回答。\n=======\nRespond in English.\n>>>>>>> feature\n路径：只改 src/。\n测试命令：npm test。\n')
const conflict = scan(tmp)
assert.ok(conflict.issues.find((i) => i.rule === 'merge-conflict-marker'), 'missed merge conflict marker')
// 代码块里的冲突标记示例不应误报
fs.writeFileSync(path.join(tmp, 'AGENTS.md'), '# Agent rules\n请用中文回答。\n路径：只改 src/。\n测试命令：npm test。\n```\n<<<<<<< HEAD\n=======\n>>>>>>>\n```\n')
assert.equal(scan(tmp).issues.filter((i) => i.rule === 'merge-conflict-marker').length, 0, 'fenced conflict marker false positive')

fs.rmSync(tmp, { recursive: true, force: true })
console.log('contextlint test OK — all 11 rules covered; baseline+diff; fences masked for text rules; recursive finds .github/; config+SARIF+CLI flags; clean file scores 100')
