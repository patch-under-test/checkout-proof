import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { fixture } from './variants.ts';

export function makeCopy(...args: Parameters<typeof fixture>) {
  const reports = fileURLToPath(new URL('../reports/', import.meta.url));
  mkdirSync(reports, { recursive: true });
  const dir = mkdtempSync(join(reports, 'receipt-'));
  writeFileSync(join(dir, 'demo.ts'), fixture(...args));
  return dir;
}

export async function serveFixture(...args: Parameters<typeof fixture>) {
  const dir = makeCopy(...args);
  const demo = await import(pathToFileURL(join(dir, 'demo.ts')).href);
  return demo.serve();
}
