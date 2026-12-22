import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { chromium, expect, type Browser } from '@playwright/test';
import { serveFixture } from './serve-fixture.ts';

// Reviewed example from the ticket. Never derive this from the app or the last run.
const required = '$72.00';
const cases = [
  ['correct receipt',             '/fixed', 'original', undefined, 'pass'],
  ['wrong amount',                '/bug',   'original', undefined, 'wrong'],
  ['right amount hidden',         '/fixed', 'hidden',   undefined, 'hidden'],
  ['history without redesign',    '/bug',   'history',  '$72.00',  'wrong'],
  ['misleading old amount',       '/bug',   'redesign', '$72.00',  'wrong'],
  ['change only the old amount',  '/bug',   'redesign', '$65.00',  'wrong'],
  ['valid, matching old amount',  '/fixed', 'redesign', '$72.00',  'pass'],
  ['valid, different old amount', '/fixed', 'redesign', '$65.00',  'pass'],
] as const;

let browser: Browser;
before(async () => { browser = await chromium.launch(); });
after(async () => { await browser?.close(); });

for (const [title, route, layout, older, verdict] of cases) {
  test(title, async () => {
    // Serve each temporary copy on its own loopback port. No working tree edits.
    const { origin, stop } = await serveFixture(layout, older);
    try {
      const page = await browser.newPage();
      try {
        await page.goto(origin + route);
        await page.getByRole('button', { name: 'Apply SAVE10' }).click();
        await page.getByRole('button', { name: 'Place order' }).click();
        const order = page.getByRole('main');
        await expect(order.getByRole('heading', { name: 'Order confirmed', exact: true })).toBeVisible();
        const paid = order.locator('p').filter({ hasText: /^Paid\s/ }).locator('strong');
        await expect(paid).toHaveCount(1);
        if (older) await expect(page.getByRole('complementary').locator('strong')).toHaveText(older);
        const shown = await paid.isVisible();
        const amount = (await paid.textContent())?.trim();
        assert.equal(amount, verdict === 'wrong' ? '$80.00' : required);
        if (shown) assert.equal((await paid.innerText()).trim(), amount);
        const observed = !shown ? 'hidden' : amount === required ? 'pass' : 'wrong';
        assert.equal(observed, verdict, 'Unexpected behavior on ' + route);
      } finally { await page.close(); }
    } finally { stop(); }
  });
}
