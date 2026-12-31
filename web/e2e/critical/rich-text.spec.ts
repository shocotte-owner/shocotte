import { expect, test } from '@playwright/test';
import { gotoAdmin, loginAsAdmin } from '../shared/auth';

test.describe('管理: リッチテキスト', { tag: '@critical' }, () => {
  test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page);
  });

  test('無効な embed URL では挿入されない', async ({ page }) => {
    await gotoAdmin(page, '/admin/articles/new');
    await page.getByTestId('rich-text-embed-button').click();
    const dialog = page.getByRole('dialog', { name: 'YouTube 動画を埋め込む' });
    await dialog
      .getByLabel('YouTube URL')
      .fill('https://example.com/not-youtube');
    await dialog.getByRole('button', { name: '実行' }).click();

    await expect(dialog.getByRole('alert')).toContainText('有効な YouTube URL');
    await dialog.getByRole('button', { name: 'キャンセル' }).click();
    await expect(dialog).toHaveCount(0);

    await page.getByRole('button', { name: 'HTML' }).click();
    const html = await page.getByPlaceholder('HTML を直接編集').inputValue();
    expect(html).not.toContain('iframe');
    expect(html).not.toMatch(/data-youtube-video/i);
  });
});
