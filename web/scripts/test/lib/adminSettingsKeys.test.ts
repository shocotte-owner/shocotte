import type { SettingRow } from '@/components/admin/BasicSiteSettingFields';
import {
  filterGeneralSettingRows,
  pickSettingRowsForSave,
} from '@/lib/adminSettingsKeys';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

/** テスト用設定行 */
function row(key: string, value = ''): SettingRow {
  return {
    key,
    value,
    publicVisible: true,
    type: 'text',
  };
}

describe('adminSettingsKeys pickSettingRowsForSave', () => {
  /** 指定キーの行だけ残す */
  it('keeps only requested setting keys', () => {
    const rows = [
      row('activeTheme', 'journal'),
      row('siteName', 'Shocotte'),
      row('memberPasswordResetEmailSubject', '{"ja":"x","en":"y"}'),
    ];

    assert.deepEqual(pickSettingRowsForSave(rows, new Set(['activeTheme'])), [
      row('activeTheme', 'journal'),
    ]);
  });

  /** general フィルタはサイト名・説明だけ */
  it('filterGeneralSettingRows drops theme and mail keys', () => {
    const rows = [
      row('siteName', 'Shocotte'),
      row('siteDescription', 'desc'),
      row('activeTheme', 'journal'),
    ];

    assert.deepEqual(
      filterGeneralSettingRows(rows).map((r) => r.key),
      ['siteName', 'siteDescription'],
    );
  });
});
