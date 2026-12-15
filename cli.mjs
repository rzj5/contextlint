#!/usr/bin/env node
import { scan, format } from './core.mjs'
const args = process.argv.slice(2)
const json = args.includes('--json') || args.includes('-j')
const dir = (args.find((a) => !a.startsWith('-')) || '.')
try {
  const report = scan(dir)
  process.stdout.write(format(report, json))
  if (report.issues.some((i) => i.severity === 'error')) process.exitCode = 1
} catch (e) {
  console.error('contextlint:', e.message)
  process.exitCode = 2
}
