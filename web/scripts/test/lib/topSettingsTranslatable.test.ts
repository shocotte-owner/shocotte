import { parseTopSectionsForEdit } from '@/lib/topSections';
import {
  applyBodyHtmlMapsToSections,
  bodyHtmlMapsFromSectionsJson,
  encodeTopMetaSettingValue,
  parseStoredTranslatableWire,
  serializeTopSectionsWithBodyHtmlMaps,
  setSectionBodyHtmlValue,
  setTopMetaTranslatableValue,
  syncBodyHtmlMapsWithSections,
  topMetaDisplayValue,
} from '@/lib/topSettingsTranslatable';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

describe('topSettingsTranslatable', () => {
  /** プレーン文字列は translatable Wire として読める */
  it('parseStoredTranslatableWire keeps plain string', () => {
    assert.equal(parseStoredTranslatableWire('タイトル'), 'タイトル');
  });

  /** JSON 文字列は locale マップ Wire として読める */
  it('parseStoredTranslatableWire parses json locale map', () => {
    assert.deepEqual(
      parseStoredTranslatableWire('{"ja":"日本語","en":"English"}'),
      { ja: '日本語', en: 'English' },
    );
  });

  /** OFF でも非主言語が残るマップは JSON のまま（既存 locale を落とさない） */
  it('encodeTopMetaSettingValue keeps non-primary locales when disabled', () => {
    const encoded = encodeTopMetaSettingValue(
      { ja: '日本語', en: 'English' },
      false,
      'ja',
    );
    assert.deepEqual(JSON.parse(encoded), { ja: '日本語', en: 'English' });
  });

  /** OFF かつ主言語のみならプレーン文字列 */
  it('encodeTopMetaSettingValue returns plain string when disabled and primary only', () => {
    assert.equal(
      encodeTopMetaSettingValue({ ja: '日本語' }, false, 'ja'),
      '日本語',
    );
  });

  /** ON 時 meta は JSON 文字列 */
  it('encodeTopMetaSettingValue returns json when enabled', () => {
    const encoded = encodeTopMetaSettingValue(
      { ja: '日本語', en: 'English' },
      true,
      'ja',
    );
    assert.deepEqual(JSON.parse(encoded), { ja: '日本語', en: 'English' });
  });

  /** top_sections から bodyHtml マップを復元する */
  it('bodyHtmlMapsFromSectionsJson reads locale map wire', () => {
    const json = JSON.stringify([
      {
        id: 'html-1',
        type: 'html',
        bodyHtml: { ja: '日本語', en: 'English' },
      },
    ]);
    assert.deepEqual(bodyHtmlMapsFromSectionsJson(json, 'ja'), {
      'html-1': { ja: '日本語', en: 'English' },
    });
  });

  /** 編集中 locale の bodyHtml をセクションへ反映する */
  it('applyBodyHtmlMapsToSections picks edit locale', () => {
    const sections = parseTopSectionsForEdit(
      JSON.stringify([{ id: 'html-1', type: 'html', bodyHtml: '' }]),
    );
    const maps = { 'html-1': { ja: '日本語', en: 'English' } };
    const ja = applyBodyHtmlMapsToSections(sections, maps, 'ja');
    const en = applyBodyHtmlMapsToSections(sections, maps, 'en');
    assert.equal(ja[0]?.type === 'html' && ja[0].bodyHtml, '日本語');
    assert.equal(en[0]?.type === 'html' && en[0].bodyHtml, 'English');
  });

  /** serialize は ON 時 locale マップ Wire を残す */
  it('serializeTopSectionsWithBodyHtmlMaps encodes locale map when enabled', () => {
    const sections = parseTopSectionsForEdit(
      JSON.stringify([{ id: 'html-1', type: 'html', bodyHtml: '日本語' }]),
    );
    const maps = { 'html-1': { ja: '日本語', en: 'English' } };
    const json = serializeTopSectionsWithBodyHtmlMaps(
      sections,
      maps,
      true,
      'ja',
    );
    const parsed = JSON.parse(json) as Array<Record<string, unknown>>;
    assert.deepEqual(parsed[0]?.bodyHtml, { ja: '日本語', en: 'English' });
  });

  /** setSectionBodyHtmlValue は 1 locale だけ更新する */
  it('setSectionBodyHtmlValue updates one locale', () => {
    const next = setSectionBodyHtmlValue({}, 'html-1', 'en', 'English');
    assert.deepEqual(next, { 'html-1': { en: 'English' } });
  });

  /** meta translatable 表示値は編集中 locale を読む */
  it('topMetaDisplayValue reads edit locale from maps', () => {
    const maps = setTopMetaTranslatableValue({}, 'topMetaTitle', 'en', 'Title');
    assert.equal(topMetaDisplayValue(maps, 'topMetaTitle', 'en'), 'Title');
    assert.equal(topMetaDisplayValue(maps, 'topMetaTitle', 'ja'), '');
  });

  /** syncBodyHtmlMapsWithSections は存在しない html 行を落とす */
  it('syncBodyHtmlMapsWithSections drops removed sections', () => {
    const sections = parseTopSectionsForEdit(
      JSON.stringify([{ id: 'html-1', type: 'html', bodyHtml: '本文' }]),
    );
    const synced = syncBodyHtmlMapsWithSections(
      { 'html-1': { ja: '旧' }, 'html-2': { ja: '削除' } },
      sections,
      'ja',
    );
    assert.deepEqual(synced, { 'html-1': { ja: '旧' } });
  });
});
