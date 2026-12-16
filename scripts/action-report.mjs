import fs from 'node:fs'

const r = JSON.parse(fs.readFileSync('contextlint-report.json', 'utf8'))
const rank = { error: 3, warn: 2, info: 1 }
const threshold = rank[process.env.FAIL_ON] || 0
const worst = Math.max(0, ...r.issues.map((i) => rank[i.severity] || 0))
const mode = r.diff ? ' (baseline diff)' : ''
const added = r.added ?? r.issues.length

console.log(`contextlint${mode}: ${r.score}/100 (${r.grade}), ${r.issues.length} issues, ${added} new, ${r.fixed ?? 0} fixed`)
if (process.env.GITHUB_OUTPUT) {
  fs.appendFileSync(process.env.GITHUB_OUTPUT, `score=${r.score}\nadded=${added}\ntotal=${r.issues.length}\n`)
}

for (const i of r.issues) {
  const sev = i.severity === 'error' ? 'error' : i.severity === 'warn' ? 'warning' : 'notice'
  const msg = `contextlint/${i.rule}: ${i.title} — ${i.msg}`
    .replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A')
  console.log(`::${sev} file=${i.file},line=${i.line},title=${JSON.stringify(i.title)}::${msg}`)
}
if (threshold > 0 && worst >= threshold) {
  console.error('::error::contextlint found blocking issues')
  process.exit(1)
}
