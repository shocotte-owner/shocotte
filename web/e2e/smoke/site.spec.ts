import { expect, test } from '@playwright/test';
import { createAdminArticle } from '../shared/articles';
import { loginAsAdmin } from '../shared/auth';

test.describe('公開サイト', { tag: '@smoke' }, () => {
  test('未公開記事は公開サイトに出ない', async ({ page }) => {
    const stamp = Date.now();
    const title = `非公開E2E ${stamp}`;
    const slug = `e2e-private-${stamp}`;

    await loginAsAdmin(page);
    await createAdminArticle(page, { title, slug, status: 'draft' });

    await page.goto(`/articles/${slug}`);
    await expect(page.getByRole('heading', { name: title })).toHaveCount(0);
    const status = await page.locator('body').textContent();
    expect(status).not.toContain(title);
  });
});
