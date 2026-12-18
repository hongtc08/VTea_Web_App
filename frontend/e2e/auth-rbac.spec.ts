import { expect, test } from '@playwright/test';
import { E2E_CONFIG, loginAs } from './helpers';

test.describe('Luồng 1: Đăng nhập & Phân quyền RBAC', () => {
  test('Đăng nhập sai mật khẩu hiển thị thông báo lỗi', async ({ page }) => {
    await page.goto('/login');
    await page.locator('#username').fill(E2E_CONFIG.staffUsername);
    await page.locator('#password').fill('SaiMatKhau999!');
    await page.getByRole('button', { name: 'Đăng nhập' }).click();

    const errorBox = page.locator('.border-red-200.bg-red-50');
    await expect(errorBox).toBeVisible({ timeout: 10_000 });
    await expect(page).toHaveURL(/\/login$/);
  });

  test('Tài khoản STAFF chỉ thấy 2 mục Sidebar và bị chặn vào /menu, /vouchers', async ({
    page,
  }) => {
    await loginAs(page, E2E_CONFIG.staffUsername, E2E_CONFIG.staffPassword);

    const navLinks = page.locator('aside nav a');
    await expect(navLinks).toHaveCount(2);
    await expect(navLinks).toHaveText(['Bán hàng (POS)', 'Hóa đơn']);

    await page.goto('/menu');
    await page.waitForURL('**/pos', { timeout: 10_000 });

    await page.goto('/vouchers');
    await page.waitForURL('**/pos', { timeout: 10_000 });
  });

  test('Tài khoản ADMIN thấy đủ 6 mục Sidebar và truy cập được /vouchers, /statistics', async ({
    page,
  }) => {
    await loginAs(page, E2E_CONFIG.adminUsername, E2E_CONFIG.adminPassword);

    const navLinks = page.locator('aside nav a');
    await expect(navLinks).toHaveCount(6);
    await expect(navLinks).toHaveText([
      'Bán hàng (POS)',
      'Thực đơn',
      'Voucher',
      'Nhân viên',
      'Hóa đơn',
      'Thống kê',
    ]);

    await page.goto('/vouchers');
    await expect(page).toHaveURL(/\/vouchers$/);

    await page.goto('/statistics');
    await expect(page).toHaveURL(/\/statistics$/);
  });

  test('Đăng xuất xóa phiên làm việc và chặn truy cập lại /pos', async ({
    page,
  }) => {
    await loginAs(page, E2E_CONFIG.staffUsername, E2E_CONFIG.staffPassword);

    await page.getByRole('button', { name: 'Đăng xuất' }).click();
    await page.waitForURL('**/login', { timeout: 10_000 });

    await page.goto('/pos');
    await page.waitForURL('**/login', { timeout: 10_000 });
  });
});
