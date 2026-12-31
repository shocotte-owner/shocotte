/**
 * EC view 外枠 class の分岐
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { ecViewShellClass } from '@/modules/ec/ecViewChrome';

describe('ecViewShellClass', () => {
  /** テーマ差し込み時は余白のみ（ページ枠を付けない） */
  it('uses content-only class when hideChrome is true', () => {
    assert.equal(
      ecViewShellClass(true, 'mx-auto max-w-3xl space-y-6 px-4 py-8'),
      'space-y-6',
    );
  });

  /** 製品既定ページはフル枠を維持する */
  it('keeps full chrome class when hideChrome is false or omitted', () => {
    const full = 'mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-6';
    assert.equal(ecViewShellClass(false, full), full);
    assert.equal(ecViewShellClass(undefined, full), full);
  });
});
