import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const original = readFileSync(new URL('./demo.ts', import.meta.url), 'utf8');

function replaceOnce(source: string, marker: string, replacement: string) {
  assert.equal(source.split(marker).length, 2, 'Fixture changed. Review marker ' + marker);
  return source.replace(marker, () => replacement);
}

// All edits are in memory. Today's markup changes before the older order is added.
export function fixture(layout: 'original' | 'hidden' | 'history' | 'redesign', older?: string) {
  const marker = '<strong id="paid">';
  if (layout === 'original') return original;
  if (layout === 'hidden') {
    return replaceOnce(original, marker, '<strong id="paid" style="visibility:hidden">');
  }
  assert(older === '$72.00' || older === '$65.00');
  const moved = layout === 'redesign';
  const page = moved ? replaceOnce(original, marker, '<strong id="current-paid">') : original;
  const tag = moved ? marker : '<strong>';
  const history = '<aside><h2>Last month</h2><p>Paid ' + tag + older + '</strong></p></aside>';
  const end = '</section></main>';
  return replaceOnce(page, end, end + history);
}
