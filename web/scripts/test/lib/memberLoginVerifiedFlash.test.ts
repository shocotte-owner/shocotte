import ja from '@/lib/locales/public/ja.json';
import { memberLoginVerifiedFlash } from '@/lib/memberLoginVerifiedFlash';
import { makePublicTranslate } from '@/lib/publicI18nHelpers';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

const t = makePublicTranslate(ja as Record<string, unknown>);

describe('memberLoginVerifiedFlash', () => {
  /** verified=1 は確認完了の成功フラッシュ */
  it('shows success flash for verified=1', () => {
    const result = memberLoginVerifiedFlash('1', t);

    assert.equal(result.tone, 'success');
    assert.match(result.flash ?? '', /確認が完了/);
  });

  /** verified=0 はリンク無効のエラーフラッシュ */
  it('shows error flash for verified=0', () => {
    const result = memberLoginVerifiedFlash('0', t);

    assert.equal(result.tone, 'error');
    assert.match(result.flash ?? '', /無効か期限切れ/);
  });

  /** 想定外の値ではフラッシュを出さない（回帰） */
  it('does not flash for missing or unexpected values', () => {
    for (const value of [null, '', '2', 'true', ' 1', '10']) {
      const result = memberLoginVerifiedFlash(value, t);
      assert.equal(result.flash, null, `unexpected flash for ${String(value)}`);
      assert.equal(result.tone, 'success');
    }
  });
});
