import { expect, type Page } from '@playwright/test';

// Independent example from the acceptance criteria. No import from the app.
export const expected = '$72.00';

export async function confirmed(page: Page) {
  const title = page.getByRole('heading', { name: 'Order confirmed', exact: true });
  await expect(title).toBeVisible();
}

export async function verifyReceipt(page: Page) {
  const paid = page.locator('#paid');
  await expect(paid).toBeVisible();
  await expect(paid).toHaveText(expected, { timeout: 1500 });
}
