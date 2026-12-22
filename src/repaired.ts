import { chromium, expect } from '@playwright/test';
import { serve } from './demo.ts';

const { origin, stop } = await serve();
try {
  const url = new URL(process.argv[2] ?? '/', origin);
  if (url.origin !== origin) throw new Error('Expected a local demo path');

  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.goto(url.href);

    // SAVE10 takes 10% off the $80 workshop ticket.
    const discountedTotal = '$72.00';
    await page.getByRole('button', { name: 'Apply SAVE10' }).click();
    await expect(page.locator('#total')).toHaveText(discountedTotal);

    await page.getByRole('button', { name: 'Place order' }).click();
    await expect(page.getByRole('heading', { name: 'Order confirmed', exact: true })).toBeVisible();
    await expect(page.getByText('SAVE10', { exact: true })).toBeVisible();
    const paid = page.locator('#paid');
    await expect(paid).toBeVisible();
    await expect(paid, 'Receipt should match the discounted total').toHaveText(discountedTotal);
  } finally {
    await browser.close();
  }
} finally {
  stop();
}
