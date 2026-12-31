import { defineConfig, devices } from '@playwright/test';

/**
 * Playwright 設定
 * baseURL は Cookie 認証のため 127.0.0.1 固定（localhost 不可）
 * make test-e2e は PLAYWRIGHT_BASE_URL を渡す。未設定時は WEB_PORT（make/config）に合わせる
 */
const baseURL =
  process.env.PLAYWRIGHT_BASE_URL ??
  `http://127.0.0.1:${process.env.WEB_PORT ?? '3000'}`;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  retries: 0,
  workers: 1,
  reporter: 'list',
  timeout: 60_000,
  expect: { timeout: 15_000 },
  use: {
    baseURL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    locale: 'ja-JP',
    // core が MySQL（local）のままのとき API を拒否させる（E2eRuntimeGuard）
    extraHTTPHeaders: {
      'X-Shocotte-E2e': '1',
    },
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});
