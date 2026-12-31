import type { SettingRow } from '@/components/admin/SettingFieldControl';
import {
  buildSitePublicCopyMapsFromRows,
  encodeSitePublicCopyMapsForStorage,
  encodeSitePublicCopyValue,
  isSiteLocaleIndependentSettingKey,
  isSitePublicCopyTranslatableKey,
  projectSitePublicCopyRows,
} from '@/lib/sitePublicCopyTranslatable';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

/** テスト用の設定行 */
function row(key: string, value: string): SettingRow {
  return { key, value, publicVisible: true, type: 'text' };
}

describe('sitePublicCopyTranslatable', () => {
  /** プレーン文字列は主言語の 1 値として読む */
  it('reads a plain description as the primary locale', () => {
    const maps = buildSitePublicCopyMapsFromRows(
      [row('siteDescription', '単一の説明')],
      'ja',
    );
    assert.deepEqual(maps.siteDescription, { ja: '単一の説明' });
  });

  /** 言語マップ JSON を編集中 locale の表示値へ投影する */
  it('projects the edit locale onto description and maintenance message', () => {
    const maps = buildSitePublicCopyMapsFromRows(
      [
        row(
          'siteDescription',
          JSON.stringify({ ja: '日本語の説明', en: 'English description' }),
        ),
        row(
          'siteMaintenanceMessage',
          JSON.stringify({ ja: 'メンテナンス中', en: 'Under maintenance' }),
        ),
        row('siteName', '単一のサイト名'),
      ],
      'ja',
    );
    const projected = projectSitePublicCopyRows(
      [
        row('siteName', '単一のサイト名'),
        row('siteDescription', 'stored-json'),
        row('siteMaintenanceMessage', 'stored-json'),
      ],
      maps,
      'en',
    );

    assert.equal(projected[0]?.value, '単一のサイト名');
    assert.equal(projected[1]?.value, 'English description');
    assert.equal(projected[2]?.value, 'Under maintenance');
  });

  /** 公開多言語 ON では言語マップ JSON を保存する */
  it('encodes a locale map when public i18n is on', () => {
    const encoded = encodeSitePublicCopyMapsForStorage(
      {
        siteDescription: { ja: '日本語の説明', en: 'English description' },
        siteMaintenanceMessage: { ja: 'メンテナンス中' },
      },
      true,
      'ja',
    );

    assert.equal(
      encoded.siteDescription,
      JSON.stringify({ ja: '日本語の説明', en: 'English description' }),
    );
    assert.equal(
      encoded.siteMaintenanceMessage,
      JSON.stringify({ ja: 'メンテナンス中' }),
    );
  });

  /** 公開多言語 OFF で主言語だけならプレーン文字列のまま */
  it('encodes a plain string when only the primary locale is present', () => {
    assert.equal(
      encodeSitePublicCopyValue({ ja: '単一の説明' }, false, 'ja'),
      '単一の説明',
    );
  });

  /** サイト名、パンくず、メンテナンスモードは言語別の対象外 */
  it('treats site name, breadcrumb, and maintenance mode as locale-independent', () => {
    assert.equal(isSiteLocaleIndependentSettingKey('siteName'), true);
    assert.equal(isSiteLocaleIndependentSettingKey('breadcrumbEnabled'), true);
    assert.equal(
      isSiteLocaleIndependentSettingKey('siteMaintenanceEnabled'),
      true,
    );
    assert.equal(
      isSiteLocaleIndependentSettingKey('adminTwoFactorEnabled'),
      true,
    );
    assert.equal(
      isSiteLocaleIndependentSettingKey('adminTwoFactorMethod'),
      true,
    );
    assert.equal(isSitePublicCopyTranslatableKey('siteDescription'), true);
    assert.equal(
      isSitePublicCopyTranslatableKey('siteMaintenanceMessage'),
      true,
    );
    assert.equal(isSiteLocaleIndependentSettingKey('siteDescription'), false);
  });
});
