// contextlint core — zero dependency, Node>=18
import fs from 'node:fs'
import path from 'node:path'

export const VERSION = '0.5.1'

export const INSTRUCTION_FILES = [
  'AGENTS.md', 'CLAUDE.md', 'GEMINI.md', 'SKILL.md',
  '.cursorrules', '.github/copilot-instructions.md', 'CONTRIBUTING.md',
]

// 把围栏代码块内的行替换为空行（保留行号）：文本类规则只看正文，避免示例被误报
export function maskFences(lines) {
  let inFence = false
  return lines.map((l) => {
    if (/^\s*(```|~~~)/.test(l)) { inFence = !inFence; return '' }
    return inFence ? '' : l
  })
}

const RULES = [
  {
    id: 'conflicting-language', severity: 'error',
    title: '语言指令互相冲突',
    check({ proseText }) {
      const zh = /用中文(回答|回复|输出)|请(用|使用)中文|always (respond|answer) in chinese/i.test(proseText)
      const en = /respond in english|answer in english|always use english|请用英文|用英语回答/i.test(proseText)
      return zh && en ? [{ line: 1, msg: '同时要求用中文和英文回答，agent 会随机选一种。明确单一语言。' }] : []
    },
  },
  {
    id: 'stale-model', severity: 'warn',
    title: '过时的模型名',
    check({ proseText, rel }) {
      const out = []
      const re = /gpt-3\.5|claude-2(?:\.1)?|davinci|code-davinci|gpt-4(?![\w-])/gi
      let m
      while ((m = re.exec(proseText))) {
        out.push({ line: proseText.slice(0, m.index).split('\n').length, msg: `发现过时模型名 "${m[0]}"，核对当前可用模型再写死。` })
      }
      return out.slice(0, 5)
    },
  },
  {
    id: 'vague-wording', severity: 'warn',
    title: '模糊、不可执行的措辞',
    check({ proseLines }) {
      const re = /尽量|适当|合理|酌情|必要时|as appropriate|where possible|try to|when needed/i
      const out = []
      proseLines.forEach((l, i) => { if (re.test(l) && !/^\s*#/.test(l)) out.push({ line: i + 1, msg: `模糊措辞 "${(l.match(re) || [''])[0]}"：改成可判定的规则（阈值/路径/命令）。` }) })
      return out.slice(0, 8)
    },
  },
  {
    id: 'no-commands', severity: 'warn',
    title: '缺少构建/测试命令',
    check({ lines }) {
      // 要求工具名紧跟动作，形成一条可复制执行的命令；散文中分别提到工具名和"测试"不算。
      const cmd = /\b(npm|pnpm|yarn|bun|npx)\s+(run\s+)?(test|build|lint|install|ci|dev|start|check|add)\b|\b(pytest|cargo\s+(test|build)|go\s+test|make(\s+\w+)?|gradle|mvn)\b/i
      const has = lines.some((l) => !/^\s*#/.test(l) && cmd.test(l))
      return has ? [] : [{ line: 1, msg: '没有写出可执行的构建/测试命令（如 npm test、pnpm build、pytest）。agent 改完代码无法自检——这是 PR 返工的头号来源。' }]
    },
  },
  {
    id: 'no-scope', severity: 'info',
    title: '缺少路径/范围约束',
    check({ text }) {
      const has = /(路径|目录|文件|\/|src\/|test\/|path|scope|don't touch|do not modify)/i.test(text)
      return has ? [] : [{ line: 1, msg: '没有说明 agent 能改/不能改哪些路径，容易越界改动。' }]
    },
  },
  {
    id: 'too-long', severity: 'info',
    title: '指令文件过长，会被截断',
    check({ lines }) {
      return lines.length > 400 ? [{ line: 401, msg: `${lines.length} 行，超过 400 行。多数 harness 会截断，后面的规则形同虚设。` }] : []
    },
  },
  {
    id: 'conflicting-commit-style', severity: 'warn',
    title: 'commit 风格指令互相冲突',
    check({ proseLines }) {
      const conventional = /conventional commit|feat\(scope\)|feat\(.*\):|type\(scope\):/i
      const plain = /plain imperative|capitalized imperative|no prefix|without prefix|plain subject/i
      let convLine = 0, plainLine = 0
      proseLines.forEach((l, i) => {
        if (i === 0 || /^\s*#/.test(l)) return
        if (conventional.test(l) && !convLine) convLine = i + 1
        if (plain.test(l) && !plainLine) plainLine = i + 1
      })
      return convLine && plainLine
        ? [{ line: plainLine, msg: `同时要求 Conventional Commits（第 ${convLine} 行）和普通祈使句 subject（第 ${plainLine} 行）。agent 会随机选一种，统一到一条。` }]
        : []
    },
  },
  {
    id: 'duplicate-rules', severity: 'warn',
    title: '重复的规则行',
    check({ proseLines }) {
      const seen = new Map()
      const out = []
      let inFence = false
      proseLines.forEach((l, i) => {
        if (/^\s*(```|~~~)/.test(l)) { inFence = !inFence; return }
        if (inFence) return
        const norm = l.trim().toLowerCase().replace(/^[-*\d.\s]+/, '')
        if (norm.length < 12 || /^\s*#/.test(l) || /^\s*$/.test(l)) return
        if (/^\s*\|/.test(l)) return // Markdown table rows (header/separator/data) are not duplicated rules
        if (/^\s*\*\*[^*]+\*\*[:：]?\s*$/.test(l)) return // bold structural headings repeat across sections legitimately
        if (/[:{}[\]<>|=]/.test(l) && /^\s*["'`]/.test(l.trim())) return // code/JSON lines
        if (seen.has(norm)) out.push({ line: i + 1, msg: `与第 ${seen.get(norm)} 行重复：「${l.trim().slice(0, 50)}」。重复指令浪费 token 且会随修改 drifting。` })
        else seen.set(norm, i + 1)
      })
      return out.slice(0, 6)
    },
  },
  {
    id: 'emphasis-overuse', severity: 'info',
    title: '全大写强调过多',
    check({ proseText }) {
      const hits = proseText.match(/\b(CRITICAL|NEVER|MUST|ALWAYS|IMPORTANT|DO NOT)\b/g) || []
      return hits.length > 5
        ? [{ line: 1, msg: `发现 ${hits.length} 处全大写强调（CRITICAL/NEVER/MUST…）。当前模型对这些不再特殊加权，改写成带理由的普通规则更有效。` }]
        : []
    },
  },
  {
    id: 'conflicting-package-manager', severity: 'warn',
    title: '包管理器命令互相冲突',
    check({ proseLines }) {
      const re = /\b(npm|pnpm|yarn|bun)\s+(install|add|ci|run|start|test|dev)\b/g
      const found = new Map()
      proseLines.forEach((l, i) => {
        if (/^\s*#/.test(l)) return
        const inLine = new Set()
        const lineRe = new RegExp(re.source, 'g')
        let m
        while ((m = lineRe.exec(l))) inLine.add(m[1].toLowerCase())
        if (inLine.size > 1) return // 同一行写「npm 或 yarn」= 明确任选，不算冲突
        for (const pm of inLine) if (!found.has(pm)) found.set(pm, i + 1)
      })
      if (found.size < 2) return []
      const parts = [...found].map(([pm, line]) => `${pm}(第 ${line} 行)`).join('、')
      return [{ line: [...found.values()][0], msg: `同一文件混用多个包管理器命令：${parts}。agent 会随机选一种，而锁文件/脚本往往只对其中一个有效——统一到单一包管理器。` }]
    },
  },
  {
    id: 'merge-conflict-marker', severity: 'error',
    title: '未解决的 Git 合并冲突标记',
    check({ proseLines }) {
      const out = []
      proseLines.forEach((l, i) => {
        if (/^(<{7}|>{7})(\s|$)/.test(l)) out.push({ line: i + 1, msg: `发现未解决的 Git 合并冲突标记「${l.slice(0, 7)}」：agent 会把两套互相矛盾的指令一起读进去（如 AGENTS.md 冲突后 OpenCode 仍注入 instructionDelta）。先解决冲突再提交。` })
      })
      return out.slice(0, 5)
    },
  },
]

const COST = { error: 15, warn: 8, info: 3 }

export function gradeOf(score) {
  return score >= 90 ? 'A' : score >= 75 ? 'B' : score >= 60 ? 'C' : 'D'
}

// 问题指纹：不含行号（行号会漂移），数字归一化避免「第 249 行」这类 msg 误判
export function fingerprint(issue) {
  return `${issue.file}|${issue.rule}|${issue.severity}|${String(issue.msg).replace(/\d+/g, '#')}`
}

export function makeBaseline(report) {
  return {
    version: 1,
    created: new Date().toISOString(),
    count: report.issues.length,
    fingerprints: [...new Set(report.issues.map(fingerprint))].sort(),
  }
}

// diff 模式：只返回相对基线新增的问题——CI 里只卡新引入的，存量问题被豁免
export function diffReport(report, baseline) {
  const base = new Set(baseline.fingerprints || [])
  const now = new Set(report.issues.map(fingerprint))
  const added = report.issues.filter((i) => !base.has(fingerprint(i)))
  const fixed = [...base].filter((fp) => !now.has(fp))
  const score = Math.max(0, 100 - added.reduce((s, i) => s + COST[i.severity], 0))
  return { ...report, issues: added, score, grade: gradeOf(score), added: added.length, fixed: fixed.length, diff: true }
}

export function lintFile(filePath, root) {
  const text = fs.readFileSync(filePath, 'utf8')
  const lines = text.split('\n')
  const proseLines = maskFences(lines)
  const proseText = proseLines.join('\n')
  const rel = path.relative(root, filePath) || path.basename(filePath)
  const issues = []
  for (const rule of RULES) {
    for (const hit of rule.check({ text, lines, proseText, proseLines, rel })) {
      issues.push({ file: rel, line: hit.line, severity: rule.severity, rule: rule.id, title: rule.title, msg: hit.msg })
    }
  }
  return { file: rel, lines: lines.length, issues }
}

// 配置文件：.contextlintrc.json —— { "rules": { "no-scope": "off", "vague-wording": "error" }, "ignore": ["vendor/", "docs/"] }
export function loadConfig(dir) {
  const p = path.join(dir, '.contextlintrc.json')
  if (!fs.existsSync(p)) return null
  try { return JSON.parse(fs.readFileSync(p, 'utf8')) } catch (e) { throw new Error(`配置文件解析失败 ${p}: ${e.message}`) }
}

export function applyConfig(report, config) {
  if (!config) return report
  const rules = config.rules || {}
  const ignore = config.ignore || []
  const isIgnored = (f) => ignore.some((pat) => f === pat || f.startsWith(pat.endsWith('/') ? pat : pat + '/') || path.basename(f) === pat)
  const issues = report.issues
    .filter((i) => !isIgnored(i.file))
    .map((i) => {
      const sev = rules[i.rule]
      if (sev === 'off' || sev === false) return null
      if (sev === 'error' || sev === 'warn' || sev === 'info') return { ...i, severity: sev }
      return i
    })
    .filter(Boolean)
  const score = Math.max(0, 100 - issues.reduce((s, i) => s + COST[i.severity], 0))
  return { ...report, files: report.files.filter((f) => !isIgnored(f.file)), issues, score, grade: gradeOf(score) }
}

export function scan(dir = '.', opts = {}) {
  const root = path.resolve(dir)
  if (!fs.existsSync(root)) throw new Error(`目录不存在: ${dir}`)
  const rootIsFile = fs.statSync(root).isFile()
  const config = opts.config !== undefined ? opts.config : loadConfig(rootIsFile ? path.dirname(root) : root)
  const found = []
  if (rootIsFile) found.push(root)
  else if (opts.recursive) {
    // 递归发现：跳过依赖/构建/版本控制目录，避免把第三方文件算进自己的分数
    const SKIP = new Set(['node_modules', '.git', 'dist', 'build', '.next', '.cache', 'coverage', 'vendor'])
    const walk = (d) => {
      let entries = []
      try { entries = fs.readdirSync(d, { withFileTypes: true }) } catch { return }
      for (const e of entries) {
        const full = path.join(d, e.name)
        if (e.isDirectory()) { if (!SKIP.has(e.name)) walk(full) }
        else if (e.isFile() && INSTRUCTION_FILES.some((n) => path.basename(n) === e.name)) found.push(full)
      }
    }
    walk(root)
  } else {
    for (const rel of INSTRUCTION_FILES) {
      const p = path.join(root, rel)
      if (fs.existsSync(p) && fs.statSync(p).isFile()) found.push(p)
    }
  }
  const files = found.map((p) => lintFile(p, root))
  const issues = files.flatMap((f) => f.issues)
  const score = Math.max(0, 100 - issues.reduce((s, i) => s + COST[i.severity], 0))
  return applyConfig({ root, files: files.map(({ file, lines }) => ({ file, lines })), issues, score, grade: gradeOf(score) }, config)
}

// SARIF 2.1.0：可直接上传 GitHub Code Scanning
export function toSarif(report) {
  const level = (s) => (s === 'error' ? 'error' : s === 'warn' ? 'warning' : 'note')
  const ids = [...new Set(report.issues.map((i) => i.rule))]
  return JSON.stringify({
    $schema: 'https://json.schemastore.org/sarif-2.1.0.json',
    version: '2.1.0',
    runs: [{
      tool: {
        driver: {
          name: 'contextlint',
          version: VERSION,
          informationUri: 'https://github.com/rzj5/contextlint',
          rules: ids.map((id) => {
            const r = RULES.find((x) => x.id === id)
            return { id, shortDescription: { text: r ? r.title : id }, defaultConfiguration: { level: r ? level(r.severity) : 'warning' } }
          }),
        },
      },
      results: report.issues.map((i) => ({
        ruleId: i.rule,
        level: level(i.severity),
        message: { text: `${i.title}: ${i.msg}` },
        locations: [{ physicalLocation: { artifactLocation: { uri: i.file }, region: { startLine: i.line } } }],
      })),
    }],
  }, null, 2)
}

export function format(report, json = false) {
  if (json) return JSON.stringify(report, null, 2)
  const { score, grade, files, issues } = report
  const head = `contextlint — ${files.length} 个指令文件 | 评分 ${score}/100 (${grade}) | ${issues.length} 个问题\n`
  if (!issues.length) return head + '\n✓ 没有发现问题。\n'
  const bySev = (s) => issues.filter((i) => i.severity === s)
  const lines = [head]
  for (const sev of ['error', 'warn', 'info']) {
    const group = bySev(sev)
    if (!group.length) continue
    lines.push(`\n[${sev.toUpperCase()}] ${group.length}`)
    for (const i of group) lines.push(`  ${i.file}:${i.line}  ${i.title}\n      ${i.msg}`)
  }
  return lines.join('\n') + '\n'
}
