/**
 * page.article-list / hub の pagination 変換
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { convertThemePartHtml } from '../../theme-import/convert-part-html';
import { readThemeImportFixturePath } from '../helpers/theme-import-fixtures';

describe('theme-import/convert-part-html — pagination', () => {
  /** page.article-list は PublicPagination に配線する */
  it('converts page.article-list pagination slot to PublicPagination', () => {
    const html = readThemeImportFixturePath('valid/page.article-list.html');
    const jsx = convertThemePartHtml({
      slug: 'e2e-import',
      partId: 'page.article-list',
      html,
    });

    assert.match(
      jsx,
      /<PublicPagination listPath=\{listPath} paginator=\{articles} locale=\{publicI18n} t=\{t} className="pt-4" \/>/,
    );
  });

  /** page.articles-hub も同様 */
  it('converts page.articles-hub pagination slot to PublicPagination', () => {
    const html = readThemeImportFixturePath('valid/page.articles-hub.html');
    const jsx = convertThemePartHtml({
      slug: 'e2e-import',
      partId: 'page.articles-hub',
      html,
    });

    assert.match(
      jsx,
      /<PublicPagination listPath=\{listPath} paginator=\{articles} locale=\{publicI18n} t=\{t} className="pt-4" \/>/,
    );
  });
});
