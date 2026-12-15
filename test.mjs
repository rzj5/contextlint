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

fs.writeFileSync(path.join(tmp, 'AGENTS.md'), `# Agent rules\n用中文回答。\n路径：只改 src/，不要改 test/。\n测试命令：npm test。构建：npm run build。\n`)
const good = scan(tmp)
assert.equal(good.issues.length, 0, 'clean file still had issues: ' + JSON.stringify(good.issues))
assert.equal(good.score, 100)
assert.equal(good.grade, 'A')

fs.rmSync(tmp, { recursive: true, force: true })
console.log('contextlint test OK — conflict/stale/vague/no-commands detected; clean file scores 100')
