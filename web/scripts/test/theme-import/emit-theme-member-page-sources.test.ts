import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { convertThemePartHtml } from '../../theme-import/convert-part-html';
import { buildMemberPageSource } from '../../theme-import/emit-theme-member-page-sources';

const ACCOUNT_WITH_LINK = `<div class="mx-auto max-w-3xl">
  <a href="/guide" class="inline-block text-sm">案内</a>
  <div data-shocotte-slot="form-view"></div>
</div>`;

describe('theme-import/emit member page publicHref', () => {
  /** 同一サイト href は publicHref の import を足す */
  it('imports publicHref when a member part has a same-site link', () => {
    const jsx = convertThemePartHtml({
      slug: 'demo',
      partId: 'page.member-account',
      html: ACCOUNT_WITH_LINK,
      skipLint: true,
    });
    const source = buildMemberPageSource('demo', 'page.member-account', jsx);

    assert.match(jsx, /publicHref\("\/guide", publicI18n\)/);
    assert.match(source, /import \{ publicHref \} from '@\/lib\/publicHref';/);
    assert.match(source, /const publicI18n = await fetchPublicI18n\(\);/);
  });

  /** リンクが無い会員部品は publicHref を import しない */
  it('omits the publicHref import when the member part has no same-site link', () => {
    const jsx = convertThemePartHtml({
      slug: 'demo',
      partId: 'page.member-account',
      html: '<div class="mx-auto"><div data-shocotte-slot="form-view"></div></div>',
      skipLint: true,
    });
    const source = buildMemberPageSource('demo', 'page.member-account', jsx);

    assert.doesNotMatch(source, /publicHref/);
  });
});
