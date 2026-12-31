import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { lintThemePartHtml } from '../../theme-import/lint-part-html';
import { themeImportViolationHasCode } from '../../theme-import/violation-codes';

describe('theme-import/lint-part-html — bind-src', () => {
  /** 未知の bind-src キーは拒否する */
  it('rejects unknown bind-src keys', () => {
    const html = `<!-- page.home.html -->
<img data-shocotte-bind-src="settings.unknownHeroImage" src="/x.jpg" alt="" class="h-12" />`;
    const result = lintThemePartHtml({
      slug: 'demo',
      partId: 'page.home',
      html,
      fileName: 'page.home.html',
    });

    assert.equal(
      result.violations.some((line) =>
        themeImportViolationHasCode(line, 'bind_src.unknown'),
      ),
      true,
    );
  });

  /** 廃止した Hero bind-src は拒否する */
  it('rejects leftover section.image bind-src', () => {
    const html = `<!-- page.home.html -->
<img data-shocotte-bind-src="section.image" src="/x.jpg" alt="" class="h-12" />`;
    const result = lintThemePartHtml({
      slug: 'demo',
      partId: 'page.home',
      html,
      fileName: 'page.home.html',
    });

    assert.equal(
      result.violations.some((line) =>
        themeImportViolationHasCode(line, 'bind_src.unknown'),
      ),
      true,
    );
  });
});
