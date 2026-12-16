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

// code fences must not trigger duplicate-rules
fs.writeFileSync(path.join(tmp, 'AGENTS.md'), `# Agent rules\n用中文回答。\n路径：只改 src/，不要改 test/。\n测试命令：npm test。构建：npm run build。\n\`\`\`json\n{"type": "input",}\n{"type": "input",}\n\`\`\`\n`)
const good = scan(tmp)
assert.equal(good.issues.filter((i) => i.rule === 'duplicate-rules').length, 0, 'code fence false positive')
assert.equal(good.issues.length, 0, 'clean file still had issues: ' + JSON.stringify(good.issues))
assert.equal(good.score, 100)
assert.equal(good.grade, 'A')

fs.rmSync(tmp, { recursive: true, force: true })
console.log('contextlint test OK — conflict/stale/vague/no-commands/commit-style/emphasis detected; code-fence safe; clean file scores 100')
