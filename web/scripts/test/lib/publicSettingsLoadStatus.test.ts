import { memberAuthGateView } from '@/lib/publicSettingsLoadStatus';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

describe('memberAuthGateView', () => {
  /** 読込中はフォームを出さない */
  it('keeps loading until settings arrive', () => {
    assert.equal(memberAuthGateView({ kind: 'loading' }), 'loading');
  });

  /** 取得失敗ではフォームを出さない（回帰） */
  it('does not show the login form when settings fail', () => {
    assert.equal(memberAuthGateView({ kind: 'error' }), 'error');
  });

  /** 空設定は利用不可（未ロード同等） */
  it('hides the form when member login flags are absent', () => {
    assert.equal(
      memberAuthGateView({ kind: 'ready', settings: {} }),
      'unavailable',
    );
  });

  /** 会員ログイン OFF は利用不可 */
  it('hides the form when login is disabled', () => {
    assert.equal(
      memberAuthGateView({
        kind: 'ready',
        settings: { memberEnabled: '1', memberLoginEnabled: '0' },
      }),
      'unavailable',
    );
  });

  /** 両方 ON なら出す */
  it('shows the form when member login is available', () => {
    assert.equal(
      memberAuthGateView({
        kind: 'ready',
        settings: { memberEnabled: '1', memberLoginEnabled: '1' },
      }),
      'available',
    );
  });
});
