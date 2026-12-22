import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { serve } from './demo.ts';
import { confirmed, verifyReceipt, expected } from './checks.ts';

const mode = process.argv[2] ?? 'bench';
if (!['weak', 'bug', 'fixed', 'bench'].includes(mode)) throw Error('Unknown mode');
const both = mode === 'bench' || mode === 'weak';
const browser = await chromium.launch();
const { origin, stop } = await serve();
const results = [];
try {
  await mkdir('reports', { recursive: true });
  for (const variant of both ? ['bug', 'fixed'] : [mode]) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    await page.goto(origin + '/' + variant);
    await page.getByRole('button', { name: 'Apply SAVE10' }).click();
    const quote = await page.locator('#total').innerText();
    await page.screenshot({ path: `reports/${variant}-quote.png` });
    await page.getByRole('button', { name: 'Place order' }).click();
    await confirmed(page);
    const paid = await page.locator('#paid').innerText();
    await page.screenshot({ path: `reports/${variant}-receipt.png` });
    const details = { variant, quote, paid, heading: 'PASS' };
    if (mode === 'weak') {
      console.log(variant.padEnd(6), 'Order confirmed   PASS');
    } else {
      console.log(variant.padEnd(6), 'quote', quote, 'paid', paid, 'expected', expected);
      let receipt = 'PASS';
      try {
        await verifyReceipt(page);
      } catch (error) {
        // Only the exact seeded mismatch is an expected failure in bench mode.
        const assertion = error as { matcherResult?: { name?: string } };
        if (variant !== 'bug' || paid !== '$80.00' ||
            assertion.matcherResult?.name !== 'toHaveText') throw error;
        if (mode === 'bug') {
          console.error('       heading PASS  |  receipt FAIL');
          console.error('Expected: ' + expected + '   Received: ' + paid);
          process.exitCode = 1;
          break;
        }
        receipt = 'FAIL';
      }
      console.log('       heading PASS  |  receipt ' + receipt);
      if (quote !== expected || (variant === 'bug' && receipt !== 'FAIL'))
        throw Error('The fixture changed. Inspect the quote and the control.');
      results.push({ ...details, receipt });
    }
    await page.close();
  }
  if (mode === 'bench') {
    await writeFile('reports/result.json', JSON.stringify(results, null, 2) + '\n');
    console.log('Reproduced 1 false green. See reports/result.json');
  }
} finally {
  stop();
  await browser.close();
}
