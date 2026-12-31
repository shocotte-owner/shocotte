import { parseThemeImportManifestJson } from '@/lib/themeImportManifest';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { THEME_IMPORT_WARNING_PREFIX } from '../../theme-import/cli-meta';
import { lintThemeImportManifestI18n } from '../../theme-import/theme-import-manifest-i18n';
import {
  THEME_IMPORT_PRODUCT_UI_STRING_HINTS,
  THEME_IMPORT_PRODUCT_UI_TO_PUBLIC_KEY,
} from '../../theme-import/theme-import-product-ui';

const listTitleJa = THEME_IMPORT_PRODUCT_UI_STRING_HINTS.find(
  (hint) =>
    THEME_IMPORT_PRODUCT_UI_TO_PUBLIC_KEY[hint] === 'ui.articles.listTitle',
);

describe('theme-import/manifest strings — product ui overlap', () => {
  /** 製品共有文言の重複は取り込みを止めず警告にする */
  it('warns on product ui duplicate in strings without failing', () => {
    const manifest = parseThemeImportManifestJson(
      JSON.stringify({
        slug: 'folio',
        name: 'Folio',
        strings: {
          'memberLogin.badge': { ja: listTitleJa ?? '', en: 'Articles' },
        },
      }),
    );

    const result = lintThemeImportManifestI18n(manifest);
    assert.equal(result.violations.length, 0);
    assert.ok(
      result.warnings.some(
        (line) =>
          line.startsWith(THEME_IMPORT_WARNING_PREFIX) &&
          line.includes('i18n.strings_product_ui_duplicate'),
      ),
    );
  });
});
