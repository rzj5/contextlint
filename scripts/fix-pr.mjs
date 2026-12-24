// Create a focused fix PR on a target repo from a fresh fork branch.
// Usage: node scripts/fix-pr.mjs <owner/repo> <branch> <file> <commit-message> <pr-title> <pr-body-file>
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const [target, branch, file, message, title, bodyFile] = process.argv.slice(2);
if (!target || !branch || !file || !message || !title || !bodyFile) {
  throw new Error('usage: node scripts/fix-pr.mjs <owner/repo> <branch> <file> <message> <title> <bodyFile>');
}
const [owner, repo] = target.split('/');
const fork = `rzj5/${repo}`;
const token = execFileSync('git', ['remote', 'get-url', 'origin'], { encoding: 'utf8' })
  .trim().match(/x-access-token:([^@]+)@/)[1];
const H = {
  Authorization: `token ${token}`,
  Accept: 'application/vnd.github+json',
  'X-GitHub-Api-Version': '2022-11-28',
  'User-Agent': 'contextlint-fix-pr',
};
const api = async (method, path, data) => {
  const r = await fetch('https://api.github.com' + path, {
    method,
    headers: { ...H, ...(data ? { 'Content-Type': 'application/json' } : {}) },
    body: data ? JSON.stringify(data) : undefined,
    signal: AbortSignal.timeout(30000),
  });
  const t = await r.text();
  if (!r.ok) throw new Error(`${method} ${path} -> ${r.status}\n${t.slice(0, 500)}`);
  return JSON.parse(t);
};
const git = (args, opts = {}) =>
  execFileSync('git', args, { encoding: 'utf8', env: { ...process.env, GIT_TERMINAL_PROMPT: '0' }, ...opts });

const upstream = await api('GET', `/repos/${owner}/${repo}`);
const base = upstream.default_branch;
const tmp = mkdtempSync(join(tmpdir(), 'contextlint-fix-'));
try {
  const url = `https://x-access-token:${token}@github.com/${fork}.git`;
  git(['clone', '--depth', '1', '--branch', base, url, tmp]);
  git(['config', 'user.name', 'rzj5'], { cwd: tmp });
  git(['config', 'user.email', 'rzj5@users.noreply.github.com'], { cwd: tmp });
  git(['checkout', '-b', branch], { cwd: tmp });
  const full = join(tmp, file);
  const patch = readFileSync(bodyFile.replace(/\.md$/, '.patch'), 'utf8');
  const before = readFileSync(full, 'utf8');
  if (!before.trim()) throw new Error('empty file: ' + file);
  writeFileSync(full, before.trimEnd() + '\n\n' + patch.trim() + '\n');
  git(['add', file], { cwd: tmp });
  git(['commit', '-m', message], { cwd: tmp });
  git(['push', 'origin', `HEAD:refs/heads/${branch}`], { cwd: tmp });
  console.log('pushed', git(['rev-parse', '--short', 'HEAD'], { cwd: tmp }).trim());
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
const existing = await api('GET', `/repos/${owner}/${repo}/pulls?state=open&head=rzj5:${branch}&base=${base}`);
if (existing.length) {
  console.log('PR already open:', existing[0].html_url);
} else {
  const pr = await api('POST', `/repos/${owner}/${repo}/pulls`, {
    title,
    head: `rzj5:${branch}`,
    base,
    body: readFileSync(bodyFile, 'utf8'),
  });
  console.log('PR created:', pr.html_url);
}
