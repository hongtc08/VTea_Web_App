import { expect, test } from '@playwright/test';
import { E2E_CONFIG, loginAs, parseVnd } from './helpers';

test.describe('Luồng 2: Bán hàng POS trọn vẹn', () => {
  test('Chọn Đường/Đá, Topping, tách dòng giỏ hàng, áp Voucher, kiểm tra VAT 10% và thanh toán', async ({
    page,
  }) => {
    await loginAs(page, E2E_CONFIG.staffUsername, E2E_CONFIG.staffPassword);

    // Chờ danh sách món tải xong
    const productGrid = page.locator('.grid.grid-cols-2').first();
    await expect(productGrid).toBeVisible({ timeout: 15_000 });

    // Dọn giỏ hàng nếu có dữ liệu cũ trong localStorage
    const clearAllBtn = page.getByRole('button', { name: 'Xóa tất cả' });
    if (await clearAllBtn.isEnabled()) {
      await clearAllBtn.click();
    }

    // Tìm kiếm món theo từ khóa
    const searchInput = page.getByPlaceholder('Tìm kiếm sản phẩm...');
    await searchInput.fill(E2E_CONFIG.productKeyword);
    const firstProductCard = productGrid
      .locator('> div')
      .filter({ hasText: E2E_CONFIG.productKeyword })
      .first();
    await expect(firstProductCard).toBeVisible({ timeout: 10_000 });

    // Lần 1: Mở ToppingModal, chọn 50% Đường, 30% Đá và 1 topping
    await firstProductCard.click();

    const sugarRow = page
      .locator('div')
      .filter({ has: page.getByText('Mức đường', { exact: true }) })
      .filter({ has: page.getByRole('button', { name: '50%', exact: true }) })
      .last();
    await sugarRow.getByRole('button', { name: '50%', exact: true }).click();

    const iceRow = page
      .locator('div')
      .filter({ has: page.getByText('Mức đá', { exact: true }) })
      .filter({ has: page.getByRole('button', { name: '30%', exact: true }) })
      .last();
    await iceRow.getByRole('button', { name: '30%', exact: true }).click();

    const toppingCards = page.locator('.grid.grid-cols-2.sm\\:grid-cols-3 > div');
    if ((await toppingCards.count()) > 0) {
      await toppingCards.first().click();
    }

    await page.getByRole('button', { name: 'Thêm vào giỏ hàng' }).click();

    // Lần 2: Thêm cùng món đó với 100% Đường, 100% Đá (mặc định) để kiểm tra tách dòng
    await firstProductCard.click();
    await page.getByRole('button', { name: 'Thêm vào giỏ hàng' }).click();

    await expect(page.getByText(/Đường 50%/)).toBeVisible();
    await expect(page.getByText(/Đường 100%/)).toBeVisible();

    // Áp dụng Voucher
    const voucherInput = page.getByPlaceholder('Nhập mã voucher...');
    await voucherInput.fill(E2E_CONFIG.voucherCode);
    await page.getByRole('button', { name: 'Áp dụng' }).click();

    const discountRow = page
      .locator('div.flex.items-center.justify-between')
      .filter({ hasText: 'Giảm giá (' });
    await expect(discountRow).toBeVisible({ timeout: 10_000 });

    // Đối chiếu công thức Tạm tính, Giảm giá, VAT 10% và Tổng cộng
    const subtotalText = await page
      .locator('div.flex.items-center.justify-between')
      .filter({ hasText: 'Tạm tính:' })
      .locator('span')
      .last()
      .innerText();
    const discountText = await discountRow.locator('span').last().innerText();
    const vatText = await page
      .locator('div.flex.items-center.justify-between')
      .filter({ hasText: 'VAT (10%):' })
      .locator('span')
      .last()
      .innerText();
    const totalText = await page
      .locator('div.flex.items-center.justify-between')
      .filter({ hasText: 'Tổng cộng:' })
      .locator('span')
      .last()
      .innerText();

    const subtotal = parseVnd(subtotalText);
    const discount = parseVnd(discountText);
    const vat = parseVnd(vatText);
    const total = parseVnd(totalText);

    expect(subtotal).toBeGreaterThan(0);
    expect(discount).toBeGreaterThan(0);
    expect(vat).toBe(Math.round((subtotal - discount) * 0.1));
    expect(total).toBe(subtotal - discount + vat);

    // Thanh toán và xác nhận modal thành công + làm sạch giỏ
    await page.getByRole('button', { name: 'Thanh toán' }).click();
    await expect(
      page.getByRole('heading', { name: 'Thanh toán thành công!' })
    ).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText(/Hóa đơn #\d+/)).toBeVisible();

    await page.getByRole('button', { name: 'Xuất bill' }).click();
    await expect(page.getByText('HÓA ĐƠN THANH TOÁN')).toBeVisible();
    await expect(page.getByText(/Mã HĐ: #\d+/)).toBeVisible();
    await expect(page.getByText('Đường 50% • Đá 30%').first()).toBeVisible();
    await expect(page.getByText('Đường 100% • Đá 100%').first()).toBeVisible();
    await expect(
      page.getByText(`Giảm giá (${E2E_CONFIG.voucherCode}):`)
    ).toBeVisible();
    await expect(page.getByText('TỔNG CỘNG:', { exact: true })).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Xuất PDF / In' })
    ).toBeVisible();

    await page.getByRole('button', { name: 'Đóng' }).last().click();
    await expect(page.getByText('Chưa có món nào')).toBeVisible();
  });
});
