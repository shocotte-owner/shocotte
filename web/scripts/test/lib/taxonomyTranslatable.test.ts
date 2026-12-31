import {
  resolveTaxonomyName,
  taxonomyNameMapToWire,
  wireTaxonomyNameToMap,
  wireToTaxonomyOption,
} from '@/lib/taxonomyTranslatable';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

describe('taxonomyTranslatable', () => {
  /** Wire string を主言語マップへ */
  it('wireTaxonomyNameToMap wraps string with primary locale', () => {
    assert.deepEqual(wireTaxonomyNameToMap('News', 'ja'), { ja: 'News' });
  });

  /** OFF 時は string Wire */
  it('taxonomyNameMapToWire returns string when multilingual disabled', () => {
    assert.equal(
      taxonomyNameMapToWire({ ja: 'ニュース', en: 'News' }, false, 'ja'),
      'ニュース',
    );
  });

  /** 編集 locale で名称を解決する */
  it('resolveTaxonomyName follows fallback order', () => {
    assert.equal(
      resolveTaxonomyName({ ja: '日本語', en: 'English' }, 'en', 'ja'),
      'English',
    );
    assert.equal(resolveTaxonomyName({ ja: '日本語' }, 'en', 'ja'), '日本語');
  });

  /** API Wire を記事フォーム選択肢へ */
  it('wireToTaxonomyOption preserves locale map', () => {
    const option = wireToTaxonomyOption(
      { id: 1, slug: 'news', name: { ja: 'ニュース', en: 'News' } },
      'ja',
    );
    assert.deepEqual(option.nameMap, { ja: 'ニュース', en: 'News' });
  });
});
