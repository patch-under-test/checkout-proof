import { chromium, expect } from '@playwright/test';
import { serve } from './demo.ts';

const path = process.argv[2];
if (!['/', '/bug', '/fixed'].includes(path)) {
  throw new Error('Usage: node check.ts /bug|/fixed|/');
}

// The ticket costs $80 with 10% off and no additional charges.
const expectedPaid = '$72.00';
const { origin, stop } = await serve();
try {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.goto(origin + path);
    await page.getByRole('button', { name: 'Apply SAVE10', exact: true }).click();
    await page.getByRole('button', { name: 'Place order', exact: true }).click();

    await expect(page.getByRole('heading', { name: 'Order confirmed', exact: true })).toBeVisible();
    const paid = page.locator('p').filter({ hasText: /^Paid\s/ }).locator('#paid');
    await expect(paid).toBeVisible();
    console.log(`${path} Paid: expected ${expectedPaid}, observed ${await paid.innerText()}`);
    await expect(paid).toHaveText(expectedPaid, { useInnerText: true });
  } finally {
    await browser.close();
  }
} finally {
  stop();
}
