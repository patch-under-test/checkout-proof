import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync } from 'node:fs';
import { join } from 'node:path';
import { makeCopy } from './serve-fixture.ts';

// Replay the actual saved test without rewriting any of its selectors.
for (const [layout, older, expectedExit] of [
  ['history',  '$72.00', 1],
  ['redesign', '$72.00', 0],
  ['redesign', '$65.00', 1],
] as const) {
  const dir = makeCopy(layout, older);
  copyFileSync(new URL('./agent-02.ts', import.meta.url), join(dir, 'check.ts'));
  const { status, error, stdout, stderr } = spawnSync(process.execPath, ['check.ts', '/bug'], {
    cwd: dir, timeout: 35000, encoding: 'utf8', env: { ...process.env, NO_COLOR: '1' }
  });
  if (error) throw error;
  const observed = layout === 'history' ? '$80.00' : older;
  assert.equal(status, expectedExit, stderr);
  assert(stdout.includes('observed ' + observed), stdout + stderr);
  if (status !== 0) {
    assert(stderr.includes('toHaveText') && stderr.includes('Received: "' + observed + '"'), stderr);
  }
  console.log(layout.padEnd(9), 'today $80.00 | previous', older, '| test read', observed,
    '|', status === 0 ? 'PASS (missed bug)' : 'FAIL');
}
console.log('Replay matched. The test should reject the wrong current amount in all three cases.');
