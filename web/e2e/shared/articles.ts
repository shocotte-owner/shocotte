import { expect, type Page } from '@playwright/test';
import { gotoAdmin } from './auth';

/** 管理画面から記事を新規作成して保存する */
export async function createAdminArticle(
  page: Page,
  options: {
    title: string;
    slug: string;
    status?: 'draft' | 'published';
    excerpt?: string;
  },
): Promise<void> {
  const status = options.status ?? 'draft';
  await gotoAdmin(page, '/admin/articles/new');
  await page.locator('#article-title').fill(options.title);
  await page.locator('#article-slug').fill(options.slug);
  if (options.excerpt !== undefined) {
    await page.locator('#article-excerpt').fill(options.excerpt);
  }
  await page.locator('#article-status').selectOption(status);
  await page.getByRole('button', { name: '保存' }).click();
  await expect(page).toHaveURL(/\/admin\/articles$/);
}
