import { defineConfig, devices } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * E2E giọng nói với micro giả của Chromium.
 *
 * Mỗi project mở một trình duyệt riêng, "micro" phát một file WAV cố định
 * (BE/tests/fixtures/*.wav). `%noloop` → phát 1 lần rồi im lặng, tránh câu
 * bị lặp/cắt giữa chừng trong bản ghi.
 *
 * Mặc định BE chạy với GEMINI_API_KEY rỗng → NLU dùng rules, kết quả ổn định.
 * Đặt E2E_USE_GEMINI=1 để BE đọc key thật từ BE/.env.
 * Nếu BE (8000) / FE (5173) đã chạy sẵn thì Playwright dùng lại server đó
 * (khi đó chế độ Gemini/rules do server đang chạy quyết định).
 */
const FE_DIR = path.dirname(fileURLToPath(import.meta.url));
const BE_DIR = path.resolve(FE_DIR, '../BE');
const FIXTURES = path.join(BE_DIR, 'tests/fixtures');

const useGemini = process.env.E2E_USE_GEMINI === '1';

function fakeMic(wav: string) {
  return {
    ...devices['Desktop Chrome'],
    permissions: ['microphone'],
    launchOptions: {
      args: [
        '--use-fake-ui-for-media-stream',
        '--use-fake-device-for-media-stream',
        `--use-file-for-fake-audio-capture=${path.join(FIXTURES, wav)}%noloop`,
      ],
    },
  };
}

export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  expect: { timeout: 15_000 },
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list']],
  use: {
    baseURL: 'http://127.0.0.1:5173',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'mic-transfer', grep: /@transfer/, use: fakeMic('transfer_kien_500k.wav') },
    { name: 'mic-confirm', grep: /@confirm/, use: fakeMic('confirm.wav') },
    { name: 'mic-cancel', grep: /@cancel/, use: fakeMic('cancel.wav') },
  ],
  webServer: [
    {
      command: 'uv run uvicorn app.main:app --host 127.0.0.1 --port 8000',
      cwd: BE_DIR,
      url: 'http://127.0.0.1:8000/api/health',
      env: useGemini ? {} : { GEMINI_API_KEY: '' },
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
      stdout: 'ignore',
      stderr: 'pipe',
    },
    {
      // node_modules/.bin có thể thiếu quyền chạy → gọi thẳng entry của Vite.
      command: 'node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5173 --strictPort',
      cwd: FE_DIR,
      url: 'http://127.0.0.1:5173',
      reuseExistingServer: !process.env.CI,
      timeout: 60_000,
    },
  ],
});