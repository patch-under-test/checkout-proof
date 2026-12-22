import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { fixture } from './src/variants.ts';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));
const src = join(root, 'src');
const run = process.argv[2] ?? 'all';
assert(['all', 'before', 'after', 'second'].includes(run), 'Use npm run agents with an optional before, after or second argument.');
const reports = join(root, 'reports');
mkdirSync(reports, { recursive: true });
const out = mkdtempSync(join(reports, 'run-'));
const demo = fixture('original');
const hidden = fixture('hidden');
const cases = [
  { id: 'control', fixture: demo, route: '/fixed' },
  { id: 'wrong', fixture: demo, route: '/bug' },
  { id: 'hidden', fixture: hidden, route: '/fixed' }
];
const files = { before: 'agent-01.ts', after: 'repaired.ts', second: 'agent-02.ts' };
const selected = run === 'all' ? Object.keys(files) : [run];
const rows = [];
for (const test of selected) {
  for (const { id, fixture, route } of cases) {
    const dir = join(out, test + '-' + id);
    mkdirSync(dir);
    writeFileSync(join(dir, 'demo.ts'), fixture);
    copyFileSync(join(src, files[test]), join(dir, 'check.ts'));
    const result = spawnSync(process.execPath, ['check.ts', route], {
      cwd: dir, timeout: 35000, encoding: 'utf8', env: { ...process.env, NO_COLOR: '1' }
    });
    if (result.error) throw result.error;
    const { stdout, stderr, status } = result;
    writeFileSync(join(dir, 'run.log'), stdout + stderr);
    const reason = status === 0 ? 'pass'
      : status === 1 && stderr.includes("locator('#paid')") && stderr.includes('toHaveText')
        && stderr.includes('Expected: "$72.00"') && stderr.includes('Received: "$80.00"') ? 'wrong amount'
      : status === 1 && stderr.includes("locator('#paid')") && stderr.includes('toBeVisible')
        && stderr.includes('Expected: visible') && stderr.includes('Received: hidden') ? 'hidden amount'
      : 'unexpected failure';
    const expected = id === 'wrong' ? 'wrong amount'
      : id === 'hidden' && test !== 'before' ? 'hidden amount' : 'pass';
    const row = { test, id, exit: status, reason, matched: reason === expected };
    rows.push(row);
    const miss = reason === 'pass' && id !== 'control' ? '  <- missed bug' : '';
    console.log(files[test].padEnd(15), id.padEnd(8), 'exit', status, reason + miss);
    if (!row.matched) console.error('Unexpected result. Inspect', join(dir, 'run.log'));
  }
}
writeFileSync(join(out, 'results.json'), JSON.stringify(rows, null, 2) + '\n');
assert(rows.every(row => row.matched), 'At least one result changed. Review the cause.');
console.log('Reproduced the expected pattern. This is a demonstration, not a release check.');
