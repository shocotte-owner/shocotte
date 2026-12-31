import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { operatorVisibleThemeDescription } from '@/lib/themeAdminDescription';

describe('operatorVisibleThemeDescription', () => {
  /** 取り込み codegen のプレースホルダは非表示 */
  it('returns empty for import codegen placeholder', () => {
    assert.equal(
      operatorVisibleThemeDescription(
        'Vendor theme imported from HTML parts (corp)',
      ),
      '',
    );
  });

  /** fixture 由来の英語説明も非表示 */
  it('returns empty for meta fixture style English', () => {
    assert.equal(
      operatorVisibleThemeDescription(
        'Corporate site theme imported from HTML parts',
      ),
      '',
    );
  });

  /** 運用者向け日本語説明はそのまま */
  it('keeps operator-facing Japanese description', () => {
    assert.equal(
      operatorVisibleThemeDescription(
        'Shocotte 標準のシンプルな公開サイトテーマ',
      ),
      'Shocotte 標準のシンプルな公開サイトテーマ',
    );
  });
});
