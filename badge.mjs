#!/usr/bin/env node
// contextlint <report.json> -> 输出 SVG 评分徽章到 stdout，可存成 SVG 放进 README。
// 这就是增长飞轮：每个用了 contextlint 的仓库都挂一个 badge，看到的人自然会来 npx。
import fs from 'node:fs'
const file = process.argv[2]
if (!file) { console.error('usage: badge.mjs <report.json>'); process.exit(2) }
const r = JSON.parse(fs.readFileSync(file, 'utf8'))
const color = r.grade === 'A' ? '#2ea043' : r.grade === 'B' ? '#3fb950' : r.grade === 'C' ? '#d29922' : '#f85149'
const esc = (s) => String(s).replace(/[<>&]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' })[c])
const w1 = 92, w2 = 58, text = `contextlint ${r.score}/100 ${r.grade}`
console.log(`<svg xmlns="http://www.w3.org/2000/svg" width="${w1 + w2}" height="20" role="img" aria-label="${esc(text)}">
  <linearGradient id="s" x2="0" y2="100%"><stop offset="0" stop-color="#bbb" stop-opacity=".1"/><stop offset="1" stop-opacity=".1"/></linearGradient>
  <clipPath id="r"><rect width="${w1 + w2}" height="20" rx="3" fill="#fff"/></clipPath>
  <g clip-path="url(#r)"><rect width="${w1}" height="20" fill="#555"/><rect x="${w1}" width="${w2}" height="20" fill="${color}"/><rect width="${w1 + w2}" height="20" fill="url(#s)"/></g>
  <g fill="#fff" text-anchor="middle" font-family="Verdana,Geneva,DejaVu Sans,sans-serif" font-size="11">
    <text x="${w1 / 2}" y="14">contextlint</text>
    <text x="${w1 + w2 / 2}" y="14">${r.score}/100 ${r.grade}</text>
  </g>
</svg>`)
