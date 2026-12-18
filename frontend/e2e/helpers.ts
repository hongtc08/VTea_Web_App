import { Page } from '@playwright/test';

export const E2E_CONFIG = {
  staffUsername: process.env.E2E_STAFF_USER || 'staff_t3',
  staffPassword: process.env.E2E_STAFF_PASS || '123456',
  adminUsername: process.env.E2E_ADMIN_USER || 'admin',
  adminPassword: process.env.E2E_ADMIN_PASS || '123456',
  voucherCode: process.env.E2E_VOUCHER_CODE || 'QA2_PERCENT10',
  productKeyword: process.env.E2E_PRODUCT_KEYWORD || 'Matcha Latte',
};

export async function loginAs(
  page: Page,
  username: string,
  password: string
): Promise<void> {
  await page.goto('/login');
  await page.locator('#username').fill(username);
  await page.locator('#password').fill(password);
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
  await page.waitForURL('**/pos', { timeout: 15_000 });
}

export function parseVnd(text: string): number {
  const digits = text.replace(/[^\d]/g, '');
  return digits ? Number(digits) : 0;
}
