import { memberFallbackPageClass } from '@/themes/_shared/member/memberFallbackPageClass';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

describe('memberFallbackPageClass', () => {
  /** ヘッダー直下に張り付かない縦余白がある */
  it('includes vertical padding so the heading is not flush with the header', () => {
    assert.match(memberFallbackPageClass, /py-10/);
    assert.doesNotMatch(memberFallbackPageClass, /py-0/);
  });

  /** 横方向も main 無余白のテーマで端に張り付かない */
  it('includes horizontal padding', () => {
    assert.match(memberFallbackPageClass, /px-4/);
  });
});
