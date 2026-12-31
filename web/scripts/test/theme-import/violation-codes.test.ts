import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  parseThemeImportViolation,
  themeImportViolation,
  themeImportViolationHasCode,
} from '../../theme-import/violation-codes';

describe('theme-import/violation-codes', () => {
  /** コードとパラメータを JSON 行へシリアライズする */
  it('serializes violation payload', () => {
    const line = themeImportViolation('list_map.empty_template', {
      fileName: 'page.article-list.html',
      slotId: 'articles',
    });

    assert.ok(line.startsWith('SHOCOTTE_VIOLATION:'));
    assert.deepEqual(parseThemeImportViolation(line), {
      code: 'list_map.empty_template',
      fileName: 'page.article-list.html',
      slotId: 'articles',
    });
    assert.ok(themeImportViolationHasCode(line, 'list_map.empty_template'));
  });

  /** プレーン文字列はパースできない */
  it('returns null for legacy plain text', () => {
    assert.equal(parseThemeImportViolation('lint failed'), null);
  });
});
