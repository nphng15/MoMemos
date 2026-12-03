import { expect, test, type Page } from '@playwright/test';

/**
 * Luồng giọng nói thật: micro giả (file WAV, xem playwright.config.ts)
 * → MediaRecorder → /api/asr → /api/intent → UI.
 */

const INITIAL_BALANCE = '2.450.000đ';
const RECORD_MS = 4_000;

async function openApp(page: Page) {
  // Lần mở đầu sau khi Vite khởi động lạnh, Vite có thể tối ưu dependency rồi
  // tự reload trang giữa chừng (làm mất trạng thái ghi âm). Mở một lần cho Vite
  // ổn định, rồi mới tải lại trang để test.
  await page.goto('/');
  await page.waitForLoadState('networkidle');

  const health = page.waitForResponse((r) => r.url().endsWith('/api/health'));
  await page.reload();
  const body = await (await health).json();
  // Không có ASR máy chủ thì app dùng Web Speech API → test này không còn ý nghĩa.
  expect(body.asr_ready, 'BE phải tải xong model ASR (asr_ready=true)').toBe(true);
  // Cho React cập nhật state asrReady sau khi nhận /api/health.
  await page.waitForTimeout(300);
}

/** Bấm micro, để micro giả phát file, bấm lần nữa để dừng; trả về transcript. */
async function speak(page: Page, startLabel: RegExp, stopLabel: RegExp): Promise<string> {
  await page.getByRole('button', { name: startLabel }).click();
  const stopButton = page.getByRole('button', { name: stopLabel });
  await expect(stopButton).toBeVisible();
  await page.waitForTimeout(RECORD_MS);

  const asr = page.waitForResponse((r) => r.url().endsWith('/api/asr'));
  const intent = page.waitForResponse((r) => r.url().endsWith('/api/intent'));
  await stopButton.click();

  const asrRes = await asr;
  expect(asrRes.status()).toBe(200);
  const { text } = (await asrRes.json()) as { text: string };
  const intentBody = await (await intent).json();
  test.info().annotations.push(
    { type: 'asr', description: text },
    { type: 'intent', description: JSON.stringify(intentBody) }
  );
  return text;
}

const balance = (page: Page) => page.getByText(/^\d{1,3}(\.\d{3})*đ$/).first();

test('transfer bằng giọng nói → thẻ xác nhận Con trai Kiên 500.000 @transfer', async ({ page }) => {
  await openApp(page);
  await speak(page, /Bấm để nói/, /Nói xong, dừng nghe/);

  await expect(page.getByRole('heading', { name: 'Xác nhận giao dịch' })).toBeVisible();
  await expect(page.getByText('Con trai Kiên', { exact: true })).toBeVisible();
  await expect(page.getByText('500.000đ', { exact: true }).first()).toBeVisible();
});

test('mở trang khi BE chưa tải xong ASR → bấm micro hỏi lại health, dùng ASR máy chủ @transfer-recheck', async ({ page }) => {
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  // Lần tải trang này BE "chưa sẵn sàng".
  await page.route('**/api/health', (route) =>
    route.fulfill({ json: { status: 'ok', asr_ready: false, gemini_configured: false } })
  );
  const firstHealth = page.waitForResponse((r) => r.url().endsWith('/api/health'));
  await page.reload();
  expect((await (await firstHealth).json()).asr_ready).toBe(false);
  // BE tải xong model: từ giờ health trả thật (asr_ready=true).
  await page.unroute('**/api/health');

  const recheck = page.waitForResponse((r) => r.url().endsWith('/api/health'));
  await speak(page, /Bấm để nói/, /Nói xong, dừng nghe/);
  expect((await (await recheck).json()).asr_ready).toBe(true);

  await expect(page.getByRole('heading', { name: 'Xác nhận giao dịch' })).toBeVisible();
  await expect(page.getByText('Con trai Kiên', { exact: true })).toBeVisible();
});

test('xác nhận bằng nút + PIN 000000 → giao dịch thành công @confirm', async ({ page }) => {
  await openApp(page);
  await page.getByRole('button', { name: /^Chuyển tiền/ }).click();
  await page.getByRole('button', { name: /^Con trai Kiên/ }).click();
  await page.getByRole('button', { name: '500.000', exact: true }).click();
  await page.getByRole('button', { name: 'Tiếp tục' }).click();
  await expect(page.getByRole('heading', { name: 'Xác nhận giao dịch' })).toBeVisible();

  await page.getByRole('button', { name: /Xác nhận/ }).click();
  const pin = page.getByRole('dialog', { name: 'Nhập mã PIN xác thực' });
  await expect(pin).toBeVisible();

  // PIN sai → báo lỗi, vẫn ở bảng PIN.
  for (let i = 0; i < 6; i++) await pin.getByRole('button', { name: 'Phím 1' }).click();
  await expect(pin.getByText('Mã PIN không đúng')).toBeVisible();

  for (let i = 0; i < 6; i++) await pin.getByRole('button', { name: 'Phím 0' }).click();
  await expect(page.getByRole('status', { name: 'Đang thanh toán' })).toBeVisible();

  await expect(page.getByText('Giao dịch thành công')).toBeVisible();
  await expect(page.getByText('1.950.000đ', { exact: true })).toBeVisible();
});

test('quay lại từ màn xác nhận → về màn chính, số dư không đổi @cancel', async ({ page }) => {
  await openApp(page);
  await page.getByRole('button', { name: /^Chuyển tiền/ }).click();
  await page.getByRole('button', { name: /^Con trai Kiên/ }).click();
  await page.getByRole('button', { name: '500.000', exact: true }).click();
  await page.getByRole('button', { name: 'Tiếp tục' }).click();
  await expect(page.getByRole('heading', { name: 'Xác nhận giao dịch' })).toBeVisible();

  await page.getByRole('button', { name: 'Quay lại' }).click();

  await expect(page.getByRole('button', { name: 'Bấm để nói' }).first()).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Xác nhận giao dịch' })).toHaveCount(0);
  await expect(balance(page)).toHaveText(INITIAL_BALANCE);
});
