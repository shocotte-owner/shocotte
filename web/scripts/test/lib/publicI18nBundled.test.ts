import { resolvePublicBundledTranslations } from '@/lib/publicI18nBundled';
import { translatePublic } from '@/lib/publicI18nHelpers';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

describe('resolvePublicBundledTranslations', () => {
  /** ja は日本語辞書 */
  it('returns Japanese bundled dictionary for ja', () => {
    const dict = resolvePublicBundledTranslations('ja');
    assert.equal(translatePublic(dict, 'ui.common.language'), '言語');
  });

  /** en は英語辞書 */
  it('returns English bundled dictionary for en', () => {
    const dict = resolvePublicBundledTranslations('en');
    assert.equal(translatePublic(dict, 'ui.common.language'), 'Language');
    assert.equal(
      translatePublic(dict, 'ui.member.login.title'),
      'Member sign-in',
    );
  });

  /** 主要キーは ja / en 両方に存在する */
  it('keeps ja and en keys aligned for member login title', () => {
    const jaDict = resolvePublicBundledTranslations('ja');
    const enDict = resolvePublicBundledTranslations('en');
    assert.equal(translatePublic(jaDict, 'ui.articles.listTitle'), '記事一覧');
    assert.equal(translatePublic(enDict, 'ui.articles.listTitle'), 'Articles');
  });

  /** 記事件数キーは ja / en 両方で補間できる */
  it('exposes ui.articles.count in ja and en', () => {
    const jaDict = resolvePublicBundledTranslations('ja');
    const enDict = resolvePublicBundledTranslations('en');
    assert.equal(
      translatePublic(jaDict, 'ui.articles.count', { count: 3 }),
      '3 件',
    );
    assert.equal(
      translatePublic(enDict, 'ui.articles.count', { count: 3 }),
      '3 articles',
    );
  });

  /** EC カート・レジ見出しは ja / en 両方にある */
  it('exposes ui.ec.cartTitle in ja and en', () => {
    const jaDict = resolvePublicBundledTranslations('ja');
    const enDict = resolvePublicBundledTranslations('en');
    assert.equal(translatePublic(jaDict, 'ui.ec.cartTitle'), 'カート');
    assert.equal(translatePublic(enDict, 'ui.ec.cartTitle'), 'Cart');
    assert.equal(translatePublic(jaDict, 'ui.ec.checkoutTitle'), 'レジ');
    assert.equal(translatePublic(enDict, 'ui.ec.checkoutTitle'), 'Checkout');
  });

  /** 公開ページ送りキーは ja / en 両方にある */
  it('exposes ui.pagination keys in ja and en', () => {
    const jaDict = resolvePublicBundledTranslations('ja');
    const enDict = resolvePublicBundledTranslations('en');
    assert.equal(translatePublic(jaDict, 'ui.pagination.previous'), '« 前へ');
    assert.equal(
      translatePublic(enDict, 'ui.pagination.previous'),
      '« Previous',
    );
    assert.equal(translatePublic(jaDict, 'ui.pagination.next'), '次へ »');
    assert.equal(translatePublic(enDict, 'ui.pagination.next'), 'Next »');
    assert.equal(
      translatePublic(jaDict, 'ui.pagination.navAria'),
      'ページ送り',
    );
    assert.equal(
      translatePublic(enDict, 'ui.pagination.navAria'),
      'Pagination',
    );
  });

  /** 未対応 locale は ja にフォールバック */
  it('falls back to ja for unknown locale', () => {
    const dict = resolvePublicBundledTranslations('fr');
    assert.equal(translatePublic(dict, 'ui.common.language'), '言語');
  });
});
