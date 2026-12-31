import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { convertThemePartHtml } from '../../theme-import/convert-part-html';
import { readThemeImportFixturePath } from '../helpers/theme-import-fixtures';

describe('theme-import/convert — footer html sanitize vars', () => {
  /** フッター HTML bind は sanitize 済み変数を dangerouslySetInnerHTML に渡す */
  it('uses safe footer html vars instead of raw settings', () => {
    const html = readThemeImportFixturePath('valid/layout.shell.html');
    const jsx = convertThemePartHtml({
      slug: 'e2e-import',
      partId: 'layout.shell',
      html,
    });

    assert.doesNotMatch(jsx, /<SiteFooter[\s/>]/);
    assert.match(
      jsx,
      /dangerouslySetInnerHTML=\{\{ __html: safeSiteFooterDescriptionHtml }}/,
    );
    assert.match(
      jsx,
      /dangerouslySetInnerHTML=\{\{ __html: safeSiteFooterCopyrightHtml }}/,
    );
    assert.doesNotMatch(
      jsx,
      /dangerouslySetInnerHTML=\{\{ __html: settings\.siteFooterDescriptionHtml/,
    );
  });
});
