#!/usr/bin/env node
import fs from 'node:fs'
import { scan, format, makeBaseline, diffReport } from './core.mjs'

const args = process.argv.slice(2)
const json = args.includes('--json') || args.includes('-j')
const recursive = args.includes('--recursive') || args.includes('-r')

function valueOf(flag) {
  const i = args.indexOf(flag)
  if (i < 0) return null
  const v = args[i + 1]
  return v && !v.startsWith('-') ? v : null
}
const saveBaseline = valueOf('--save-baseline')
const diffFile = valueOf('--diff')

// 位置参数：排除所有 flag 及其取值
const flagsWithValue = ['--save-baseline', '--diff']
const positional = args.filter((a, i) => {
  if (a.startsWith('-')) return false
  if (i > 0 && flagsWithValue.includes(args[i - 1])) return false
  return true
})
const dir = positional[0] || '.'

try {
  let report = scan(dir, { recursive })
  if (saveBaseline) {
    const baseline = makeBaseline(report)
    fs.writeFileSync(saveBaseline, JSON.stringify(baseline, null, 2) + '\n')
    process.stdout.write(`baseline saved: ${saveBaseline} (${baseline.count} issues fingerprinted)\n`)
  } else {
    if (diffFile && fs.existsSync(diffFile)) {
      report = diffReport(report, JSON.parse(fs.readFileSync(diffFile, 'utf8')))
    }
    process.stdout.write(format(report, json))
    if (report.issues.some((i) => i.severity === 'error')) process.exitCode = 1
  }
} catch (e) {
  console.error('contextlint:', e.message)
  process.exitCode = 2
}
