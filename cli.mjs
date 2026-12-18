#!/usr/bin/env node
import fs from 'node:fs'
import { scan, format, makeBaseline, diffReport, toSarif, loadConfig, VERSION } from './core.mjs'

const args = process.argv.slice(2)
const json = args.includes('--json') || args.includes('-j')
const recursive = args.includes('--recursive') || args.includes('-r')
const sarif = args.includes('--sarif')

if (args.includes('--help') || args.includes('-h')) {
  console.log(`contextlint ${VERSION} — lint AI agent instruction files

Usage:
  contextlint [dir] [options]

Options:
  -r, --recursive            Scan instruction files in subdirectories too
  -j, --json                 Machine-readable JSON output
      --sarif                SARIF 2.1.0 output (GitHub Code Scanning)
      --save-baseline <file> Save current issues as a baseline
      --diff <file>          Only report issues not in the baseline
      --config <file>        Use a config file (default: <dir>/.contextlintrc.json)
      --fail-on <level>      Exit 1 on error|warn|info|none (default: error)
  -h, --help                 Show this help
  -v, --version              Show version

Config (.contextlintrc.json):
  { "rules": { "no-scope": "off", "vague-wording": "error" }, "ignore": ["vendor/"] }`)
  process.exit(0)
}
if (args.includes('--version') || args.includes('-v')) {
  console.log(VERSION)
  process.exit(0)
}

function valueOf(flag) {
  const i = args.indexOf(flag)
  if (i < 0) return null
  const v = args[i + 1]
  return v && !v.startsWith('-') ? v : null
}
const saveBaseline = valueOf('--save-baseline')
const diffFile = valueOf('--diff')
const configFile = valueOf('--config')
const failOn = valueOf('--fail-on') || 'error'

// 位置参数：排除所有 flag 及其取值
const flagsWithValue = ['--save-baseline', '--diff', '--config', '--fail-on']
const positional = args.filter((a, i) => {
  if (a.startsWith('-')) return false
  if (i > 0 && flagsWithValue.includes(args[i - 1])) return false
  return true
})
const dir = positional[0] || '.'

try {
  const config = configFile ? JSON.parse(fs.readFileSync(configFile, 'utf8')) : undefined
  let report = scan(dir, { recursive, config })
  if (saveBaseline) {
    const baseline = makeBaseline(report)
    fs.writeFileSync(saveBaseline, JSON.stringify(baseline, null, 2) + '\n')
    process.stdout.write(`baseline saved: ${saveBaseline} (${baseline.count} issues fingerprinted)\n`)
  } else {
    if (diffFile && fs.existsSync(diffFile)) {
      report = diffReport(report, JSON.parse(fs.readFileSync(diffFile, 'utf8')))
    }
    process.stdout.write(sarif ? toSarif(report) : format(report, json))
    const rank = { error: 3, warn: 2, info: 1, none: 0 }
    const threshold = rank[failOn] ?? 3
    if (threshold > 0 && report.issues.some((i) => (rank[i.severity] || 0) >= threshold)) process.exitCode = 1
  }
} catch (e) {
  console.error('contextlint:', e.message)
  process.exitCode = 2
}
