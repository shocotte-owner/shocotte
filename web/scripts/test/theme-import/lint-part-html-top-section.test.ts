import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { buildHomeArticlesListMapSectionHtml } from '../../theme-import/catalog-list-map-snippets';
import { lintTopHomeSectionRegions } from '../../theme-import/lint-part-html-top-section';
import { themeImportViolationHasCode } from '../../theme-import/violation-codes';

/**
 * 枠だけの page.home HTML
 */
function framesOnlyHomeHtml(): string {
  return `<!-- page.home.html -->
<div class="space-y-8">
  <div data-shocotte-top-section="html" data-shocotte-section="html">
    <div data-shocotte-slot="top-html-body"></div>
  </div>
  <section data-shocotte-top-section="articles" data-shocotte-section="articles">
    ${buildHomeArticlesListMapSectionHtml('space-y-4')}
  </section>
</div>`;
}

describe('theme-import/lint-part-html-top-section', () => {
  /** 枠とラッパーだけなら合法 */
  it('accepts page.home with only html and articles frames', () => {
    const violations = lintTopHomeSectionRegions({
      html: framesOnlyHomeHtml(),
      fileName: 'page.home.html',
    });

    assert.deepEqual(violations, []);
  });

  /** 枠外のページ本体は拒否する */
  it('rejects operator visual placed outside the html frame', () => {
    const html = `<!-- page.home.html -->
<section>
  <h1>未来を創る、確かな技術力</h1>
</section>
${framesOnlyHomeHtml()}`;
    const violations = lintTopHomeSectionRegions({
      html,
      fileName: 'page.home.html',
    });

    assert.equal(
      violations.some((line) =>
        themeImportViolationHasCode(line, 'top_section.outside_markup'),
      ),
      true,
    );
  });
});
