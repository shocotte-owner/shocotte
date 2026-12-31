import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  mobileNavShellClassName,
  mobileNavToggleClassName,
} from '@/themes/_shared/frame/importedSiteNavBreakpoint';

describe('importedSiteNavBreakpoint', () => {
  /** hidden + md:flex なら md 未満でトグル */
  it('returns md:hidden for hidden md:flex nav', () => {
    assert.equal(
      mobileNavToggleClassName('hidden min-w-0 items-center gap-8 md:flex'),
      'md:hidden',
    );
  });

  /** sm / lg も対応 */
  it('maps sm:flex and lg:flex to matching toggle hide', () => {
    assert.equal(mobileNavToggleClassName('hidden sm:flex gap-4'), 'sm:hidden');
    assert.equal(mobileNavToggleClassName('hidden lg:flex gap-4'), 'lg:hidden');
  });

  /** 常時表示ナビはトグル不要 */
  it('returns null when nav is always visible', () => {
    assert.equal(mobileNavToggleClassName('flex min-w-0 gap-4'), null);
    assert.equal(mobileNavToggleClassName(''), null);
  });

  /** hidden だけ（ブレーク flex 無し）はトグルしない */
  it('returns null when hidden without breakpoint flex', () => {
    assert.equal(mobileNavToggleClassName('hidden'), null);
  });

  /** 狭幅ラッパは右寄せ、デスクトップは contents */
  it('builds shell class that right-aligns toggle under breakpoint', () => {
    assert.equal(
      mobileNavShellClassName('md:hidden'),
      'flex flex-1 items-center justify-end md:contents',
    );
    assert.equal(
      mobileNavShellClassName('sm:hidden'),
      'flex flex-1 items-center justify-end sm:contents',
    );
    assert.equal(
      mobileNavShellClassName('lg:hidden'),
      'flex flex-1 items-center justify-end lg:contents',
    );
  });
});
