import fs from 'node:fs'

const r = JSON.parse(fs.readFileSync('contextlint-report.json', 'utf8'))
const badge = r.score >= 90 ? '🟢' : r.score >= 60 ? '🟡' : '🔴'
console.log(`### ${badge} contextlint: ${r.score}/100 (${r.grade})`)
console.log('')
console.log(r.diff
  ? `Baseline diff: **${r.added} new**, ${r.fixed} fixed.`
  : `Scanned ${r.files.length} instruction file(s).`)
if (!r.issues.length) {
  console.log('\n✅ No issues found.')
} else {
  console.log('\n| Severity | Rule | File:Line | Message |')
  console.log('|---|---|---|---|')
  for (const i of r.issues.slice(0, 25)) {
    console.log(`| ${i.severity} | \`${i.rule}\` | ${i.file}:${i.line} | ${String(i.msg).replace(/\|/g, '\\|')} |`)
  }
  if (r.issues.length > 25) console.log(`\n_...and ${r.issues.length - 25} more._`)
}
