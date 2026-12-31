import {
  isNavHrefActive,
  withHorizontalNavLinkClass,
} from '@/themes/_shared/frame/siteNavActive';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

describe('theme-shared/siteNavActive', () => {
  /** トップは完全一致だけ */
  it('treats home as current only on the root path', () => {
    assert.equal(isNavHrefActive('/', '/'), true);
    assert.equal(isNavHrefActive('/about', '/'), false);
    assert.equal(isNavHrefActive('/articles', '/'), false);
  });

  /** 記事ハブは一覧と詳細 */
  it('treats articles hub as current for list and detail', () => {
    assert.equal(isNavHrefActive('/articles', '/articles'), true);
    assert.equal(isNavHrefActive('/articles/hello', '/articles'), true);
    assert.equal(isNavHrefActive('/about', '/articles'), false);
  });

  /** その他はパス完全一致。末尾スラッシュは同一視 */
  it('matches other hrefs exactly after trimming trailing slash', () => {
    assert.equal(isNavHrefActive('/about', '/about'), true);
    assert.equal(isNavHrefActive('/about/', '/about'), true);
    assert.equal(isNavHrefActive('/about/team', '/about'), false);
  });

  /** locale プレフィックス付き pathname と無印 href を同一視する */
  it('compares locale-prefixed pathname against a bare href', () => {
    const locales = ['ja', 'en'];
    assert.equal(isNavHrefActive('/en', '/', locales), true);
    assert.equal(isNavHrefActive('/en/about', '/', locales), false);
    assert.equal(isNavHrefActive('/en/articles', '/articles', locales), true);
    assert.equal(
      isNavHrefActive('/en/articles/hello', '/articles', locales),
      true,
    );
    assert.equal(isNavHrefActive('/en/about', '/about', locales), true);
    assert.equal(isNavHrefActive('/en/about', '/en/about', locales), true);
  });

  /** 部品 1 件テンプレの class だけでは CMS 件数で折り返してヘッダが壊れる */
  it('keeps imported nav links from wrapping when CMS has many items', () => {
    const folioLike =
      'text-sm tracking-wider text-muted transition hover:text-foreground aria-[current=page]:text-accent';
    const resolved = withHorizontalNavLinkClass(folioLike);
    assert.match(resolved, /\bshrink-0\b/);
    assert.match(resolved, /\bwhitespace-nowrap\b/);
    assert.equal(
      resolved.includes('shrink-0 shrink-0'),
      false,
      'must not duplicate shrink-0',
    );
  });

  /** 既にある class は重ねない */
  it('does not duplicate shrink-0 or whitespace-nowrap', () => {
    const existing = 'shrink-0 whitespace-nowrap text-sm';
    assert.equal(withHorizontalNavLinkClass(existing), existing);
  });
});
