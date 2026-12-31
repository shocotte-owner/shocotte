import { expect, type Page } from '@playwright/test';

/**
 * 公開 API からサイト名を読む
 */
export async function readPublicSiteName(page: Page): Promise<string> {
  const res = await page.request.get('/api/settings', {
    headers: { Accept: 'application/json' },
  });
  expect(res.ok(), `GET /api/settings → ${res.status()}`).toBeTruthy();
  const settings = (await res.json()) as Record<string, string | null>;
  const name = (settings.siteName ?? '').trim();
  expect(name.length, 'public siteName must be non-empty').toBeGreaterThan(0);

  return name;
}
