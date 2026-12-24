// Create a focused exact-replacement PR on a target repo from a fresh fork branch.
// Usage: node scripts/replace-pr.mjs <owner/repo> <branch> <file> <message> <title> <bodyFile> <oldFile> <newFile>
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const [target, branch, file, message, title, bodyFile, oldFile, newFile] = process.argv.slice(2);
if (!target || !branch || !file || !message || !title || !bodyFile || !oldFile || !newFile) {
  throw new Error('usage: node scripts/replace-pr.mjs <owner/repo> <branch> <file> <message> <title> <bodyFile> <oldFile> <newFile>');
}
const [owner, repo] = target.split('/');
const fork = `rzj5/${repo}`;
const token = execFileSync('git', ['remote', 'get-url', 'origin'], { encoding: 'utf8' })
  .trim().match(/x-access-token:([^@]+)@/)[1];
const H = {
  Authorization: `token ${token}`,
  Accept: 'application/vnd.github+json',
  'X-GitHub-Api-Version': '2022-11-28',
  'User-Agent': 'contextlint-replace-pr',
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
const tmp = mkdtempSync(join(tmpdir(), 'contextlint-replace-'));
try {
  const url = `https://x-access-token:${token}@github.com/${fork}.git`;
  git(['clone', '--depth', '1', '--branch', base, url, tmp]);
  git(['config', 'user.name', 'rzj5'], { cwd: tmp });
  git(['config', 'user.email', 'rzj5@users.noreply.github.com'], { cwd: tmp });
  git(['checkout', '-b', branch], { cwd: tmp });
  const full = join(tmp, file);
  const before = readFileSync(full, 'utf8');
  const pairs = JSON.parse(readFileSync(oldFile, 'utf8'));
  const after = readFileSync(newFile, 'utf8');
  let out = before;
  for (let i = 0; i < pairs.length; i++) {
    if (!out.includes(pairs[i])) throw new Error('replacement anchor ' + i + ' not found');
    out = out.replace(pairs[i], after.split('\n')[i]);
  }
  writeFileSync(full, out);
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
