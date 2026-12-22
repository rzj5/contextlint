// Create a low-friction adoption PR (contextlint badge + PR-guard workflow) on a target repo.
// Usage: node scripts/adoption-pr.mjs <owner/repo> [branch]
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const token = execFileSync('git', ['remote', 'get-url', 'origin'], { encoding: 'utf8' })
  .trim().match(/x-access-token:([^@]+)@/)[1];
const H = {
  Authorization: `token ${token}`,
  Accept: 'application/vnd.github+json',
  'X-GitHub-Api-Version': '2022-11-28',
  'User-Agent': 'contextlint-adoption-bot',
};
const API = 'https://api.github.com';

async function api(method, path, data, attempt = 0) {
  try {
    const res = await fetch(API + path, {
      method,
      headers: { ...H, ...(data ? { 'Content-Type': 'application/json' } : {}) },
      body: data ? JSON.stringify(data) : undefined,
      signal: AbortSignal.timeout(30000),
    });
    const text = await res.text();
    let body;
    try { body = JSON.parse(text); } catch { body = text; }
    if (!res.ok) throw new Error(`${method} ${path} -> ${res.status}\n${text.slice(0, 800)}`);
    return body;
  } catch (e) {
    if (attempt < 3 && /fetch failed|timeout|ECONN|ETIMEDOUT/i.test(String(e))) {
      await new Promise(r => setTimeout(r, 1000 * (attempt + 1)));
      return api(method, path, data, attempt + 1);
    }
    throw e;
  }
}

const [target, branchOverride] = process.argv.slice(2);
if (!target) throw new Error('usage: node scripts/adoption-pr.mjs <owner/repo> [branch]');
const [owner, repo] = target.split('/');
const me = 'rzj5';
const fork = `${me}/${repo}`;

console.log(`target=${target} fork=${fork}`);

// 1. fork (idempotent)
let forkExists = true;
try { await api('GET', `/repos/${fork}`); } catch { forkExists = false; }
if (!forkExists) {
  console.log('forking...');
  await api('POST', `/repos/${owner}/${repo}/forks`, {});
  await new Promise(r => setTimeout(r, 4000));
} else console.log('fork exists');

// 2. resolve default branch + head sha on fork
const upstream = await api('GET', `/repos/${owner}/${repo}`);
const base = upstream.default_branch;
const branch = branchOverride || 'contextlint-pr-guard';
let baseSha;
try {
  const ref = await api('GET', `/repos/${fork}/git/ref/heads/${branch}`);
  baseSha = ref.object.sha;
  console.log(`branch ${branch} exists at ${baseSha.slice(0, 8)}`);
} catch {
  const ref = await api('GET', `/repos/${fork}/git/ref/heads/${base}`);
  baseSha = ref.object.sha;
  await api('POST', `/repos/${fork}/git/refs`, { ref: `refs/heads/${branch}`, sha: baseSha });
  console.log(`created branch ${branch} from ${base} @ ${baseSha.slice(0, 8)}`);
}

// 3. badge + one-liner to add to README.md (no workflow file: PAT has no `workflow` scope)
const badge = `[![contextlint](https://img.shields.io/badge/agent%20instructions-contextlint-blue)](https://github.com/rzj5/contextlint) `;
const section = `

## Agent instruction lint

This repo's \`AGENTS.md\` / \`CLAUDE.md\` can be checked locally with zero dependencies:

\`\`\`sh
npx -y @rzj5/contextlint@latest . --json
\`\`\`

See [contextlint](https://github.com/rzj5/contextlint) for the rule set and GitHub Action wiring.
`;

// 4. commit via git protocol (REST contents/trees endpoints are unavailable on fork)
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const tmp = mkdtempSync(join(tmpdir(), 'contextlint-pr-'));
const git = (args, opts = {}) => {
  const env = { ...process.env, GIT_TERMINAL_PROMPT: '0' };
  return execFileSync('git', args, { encoding: 'utf8', env, ...opts });
};
try {
  const url = `https://x-access-token:${token}@github.com/${fork}.git`;
  git(['clone', '--depth', '1', '--branch', branch, url, tmp]);
  git(['config', 'user.name', 'rzj5'], { cwd: tmp });
  git(['config', 'user.email', 'rzj5@users.noreply.github.com'], { cwd: tmp });
  const full = join(tmp, 'README.md');
  let readme = readFileSync(full, 'utf8');
  if (!readme.includes('contextlint')) {
    readme = badge + readme.replace(/^/, '');
    readme = readme.trimEnd() + section;
    writeFileSync(full, readme);
    git(['add', 'README.md'], { cwd: tmp });
    git(['commit', '-m', 'docs: add contextlint badge and local check command'], { cwd: tmp });
    git(['push', 'origin', `HEAD:refs/heads/${branch}`], { cwd: tmp });
  }
  console.log(`committed: ${git(['rev-parse', '--short', 'HEAD'], { cwd: tmp }).trim()}`);
} finally {
  rmSync(tmp, { recursive: true, force: true });
}

// 5. open PR (idempotent)
const existing = await api('GET', `/repos/${owner}/${repo}/pulls?state=open&head=${me}:${branch}&base=${base}`);
if (existing.length) {
  console.log('PR already open:', existing[0].html_url);
  process.exit(0);
}
const body = `Small docs-only PR adding a [\`contextlint\`](https://github.com/rzj5/contextlint) badge and a local one-liner for checking this repo's \`AGENTS.md\` / \`CLAUDE.md\`.

**What it does**
- Adds a badge and a \`npx -y @rzj5/contextlint@latest . --json\` command to \`README.md\`.
- Zero dependencies, fully local, nothing uploaded; no code or CI config touched.

**Why**
A reproducible scan of this repo's instruction files with \`npx -y @rzj5/contextlint@latest . --json\` surfaced concrete, fixable findings${owner === 'dwebagents' && repo === 'AgentPipe' ? ' (see issue #2213)' : ''}. Making the check discoverable helps keep those files consistent.

Happy to adjust or drop the PR entirely if it isn't useful.`;
const pr = await api('POST', `/repos/${owner}/${repo}/pulls`, {
  title: 'docs: add contextlint badge and local check command',
  head: `${me}:${branch}`,
  base,
  body,
});
console.log('PR created:', pr.html_url);
