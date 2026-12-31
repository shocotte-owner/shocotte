import {
  ARTICLE_TRANSLATABLE_WIRE_KEYS,
  CONTENT_EDIT_SAVE_STRATEGY,
  getTranslatableFieldValue,
  hasTranslatableLocaleContent,
  localeMapToSettingsStorageWire,
  localeMapToStoredWire,
  localeMapToWire,
  setTranslatableFieldValue,
  translatableMapsToWireRecord,
  wireRecordToTranslatableMaps,
  wireToLocaleMap,
} from '@/lib/translatableContent';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

describe('translatableContent', () => {
  /** 保存はフォーム全体送信 */
  it('uses full form submit strategy', () => {
    assert.equal(CONTENT_EDIT_SAVE_STRATEGY, 'fullFormSubmit');
  });

  /** OFF 時は string Wire を主言語マップへ */
  it('wireToLocaleMap wraps string with primary locale', () => {
    assert.deepEqual(wireToLocaleMap('見出し', 'ja'), { ja: '見出し' });
  });

  /** ON 時は locale マップをそのまま保持 */
  it('wireToLocaleMap copies locale map wire', () => {
    assert.deepEqual(wireToLocaleMap({ ja: '日本語', en: 'English' }, 'ja'), {
      ja: '日本語',
      en: 'English',
    });
  });

  /** 配列など未知形は空マップ */
  it('wireToLocaleMap rejects arrays and unknown shapes', () => {
    assert.deepEqual(wireToLocaleMap(['x'], 'ja'), {});
    assert.deepEqual(wireToLocaleMap(1, 'ja'), {});
  });

  /** OFF 時 Wire は主言語の 1 文字列のみ */
  it('localeMapToWire returns string when multilingual disabled', () => {
    assert.equal(
      localeMapToWire({ ja: '見出し', en: 'Title' }, false, 'ja'),
      '見出し',
    );
    assert.equal(localeMapToWire({ ja: '' }, false, 'ja'), null);
  });

  /** ON 時 Wire は非空 locale だけのマップ */
  it('localeMapToWire returns map when multilingual enabled', () => {
    assert.deepEqual(
      localeMapToWire({ ja: '日本語', en: 'English', fr: '' }, true, 'ja'),
      { ja: '日本語', en: 'English' },
    );
    assert.equal(localeMapToWire({}, true, 'ja'), null);
  });

  /** JSON 木内保存は空を空文字にする */
  it('localeMapToStoredWire uses empty string for null wire', () => {
    assert.equal(localeMapToStoredWire({ ja: '' }, false, 'ja'), '');
    assert.equal(
      localeMapToStoredWire({ ja: '見出し' }, false, 'ja'),
      '見出し',
    );
  });

  /** 編集 locale 切替で他 locale の値を落とさない */
  it('setTranslatableFieldValue keeps other locales', () => {
    const maps = setTranslatableFieldValue(
      { title: { ja: '日本語', en: 'English' } },
      'title',
      'en',
      'Updated',
    );
    assert.equal(getTranslatableFieldValue(maps, 'title', 'ja'), '日本語');
    assert.equal(getTranslatableFieldValue(maps, 'title', 'en'), 'Updated');
  });

  /** API レコードからフォームマップへ一括変換 */
  it('wireRecordToTranslatableMaps normalizes mixed wire shapes', () => {
    const maps = wireRecordToTranslatableMaps(
      {
        title: '単一言語',
        body: { ja: '本文', en: 'Body' },
      },
      ARTICLE_TRANSLATABLE_WIRE_KEYS,
      'ja',
    );
    assert.deepEqual(maps.title, { ja: '単一言語' });
    assert.deepEqual(maps.body, { ja: '本文', en: 'Body' });
  });

  /** フォーム全体送信で OFF 時は string、ON 時はマップ */
  it('translatableMapsToWireRecord matches admin wire contract', () => {
    const maps = wireRecordToTranslatableMaps(
      {
        title: { ja: '見出し', en: 'Title' },
        body: { ja: '本文' },
      },
      ARTICLE_TRANSLATABLE_WIRE_KEYS,
      'ja',
    );

    const offWire = translatableMapsToWireRecord(
      maps,
      ARTICLE_TRANSLATABLE_WIRE_KEYS,
      false,
      'ja',
    );
    assert.equal(offWire.title, '見出し');
    assert.equal(offWire.body, '本文');

    const onWire = translatableMapsToWireRecord(
      maps,
      ARTICLE_TRANSLATABLE_WIRE_KEYS,
      true,
      'ja',
    );
    assert.deepEqual(onWire.title, { ja: '見出し', en: 'Title' });
    assert.deepEqual(onWire.body, { ja: '本文' });
  });

  /** 翻訳サマリー用: locale に非空フィールドがあるか */
  it('hasTranslatableLocaleContent detects non-empty fields', () => {
    const maps = wireRecordToTranslatableMaps(
      { title: { ja: '日本語', en: '' } },
      ['title'],
      'ja',
    );
    assert.equal(hasTranslatableLocaleContent(maps, ['title'], 'ja'), true);
    assert.equal(hasTranslatableLocaleContent(maps, ['title'], 'en'), false);
  });
});

describe('localeMapToSettingsStorageWire', () => {
  /** 設定保存用 Wire は OFF でも非主言語を残す */
  it('keeps non-primary when disabled', () => {
    assert.deepEqual(
      localeMapToSettingsStorageWire(
        { ja: '見出し', en: 'Title' },
        false,
        'ja',
      ),
      { ja: '見出し', en: 'Title' },
    );
    assert.equal(
      localeMapToSettingsStorageWire({ ja: '見出し' }, false, 'ja'),
      '見出し',
    );
  });
});
