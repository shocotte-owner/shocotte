import en from '@/lib/locales/public/en.json';
import ja from '@/lib/locales/public/ja.json';
import { makePublicTranslate } from '@/lib/publicI18nHelpers';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

const SITE_NOT_FOUND_KEYS = [
  'ui.siteNotFound.title',
  'ui.siteNotFound.body',
  'ui.siteNotFound.toTop',
] as const;

describe('siteNotFound public i18n', () => {
  /** ja / en ともサイト 404 キーが解決し、記事 notFound と別である */
  it('resolves site keys in ja and en without using articles.notFound', () => {
    const tJa = makePublicTranslate(ja as Record<string, unknown>);
    const tEn = makePublicTranslate(en as Record<string, unknown>);

    for (const key of SITE_NOT_FOUND_KEYS) {
      const jaText = tJa(key);
      const enText = tEn(key);
      assert.notEqual(jaText, key);
      assert.notEqual(enText, key);
      assert.notEqual(jaText, enText);
    }

    assert.notEqual(tJa('ui.siteNotFound.title'), tJa('ui.articles.notFound'));
    assert.notEqual(tEn('ui.siteNotFound.title'), tEn('ui.articles.notFound'));
  });

  /** 日本語既定文言が辞書にある（直書き回帰の否定） */
  it('keeps the previous Japanese default copy in ja.json', () => {
    const tJa = makePublicTranslate(ja as Record<string, unknown>);
    assert.equal(tJa('ui.siteNotFound.title'), 'ページが見つかりません');
    assert.equal(
      tJa('ui.siteNotFound.body'),
      'お探しのページは存在しないか、移動した可能性があります。',
    );
    assert.equal(tJa('ui.siteNotFound.toTop'), 'トップページへ');
  });
});
