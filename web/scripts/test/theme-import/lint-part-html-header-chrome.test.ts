import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { lintLayoutShellHeaderChromeViolations } from '../../theme-import/lint-part-html-header-chrome';
import {
  parseThemeImportViolation,
  themeImportViolationHasCode,
} from '../../theme-import/violation-codes';

describe('theme-import/lint-part-html-header-chrome', () => {
  /** header 無しはヘッダー動的クローム lint をスキップする */
  it('skips when layout.shell has no header element', () => {
    const violations = lintLayoutShellHeaderChromeViolations({
      fileName: 'layout.shell.html',
      html: '<div class="theme-demo"><main data-shocotte-slot="children"></main></div>',
    });
    assert.deepEqual(violations, []);
  });

  /** header-extras スロット必須 */
  it('rejects layout.shell header without header-extras slot', () => {
    const violations = lintLayoutShellHeaderChromeViolations({
      fileName: 'layout.shell.html',
      html: `<header class="flex">
  <div data-shocotte-slot="user-menu" class="flex shrink-0 items-center">
    <span class="whitespace-nowrap">ログイン</span>
  </div>
</header>`,
    });
    assert.ok(
      violations.some((line) =>
        themeImportViolationHasCode(line, 'layout.missing_header_extras'),
      ),
    );
    const parsed = parseThemeImportViolation(
      violations.find((line) =>
        themeImportViolationHasCode(line, 'layout.missing_header_extras'),
      ) ?? '',
    );
    assert.equal(parsed?.slotId, 'header-extras');
  });

  /** header-extras / user-menu は shrink-0 必須 */
  it('rejects header chrome slots without shrink-0', () => {
    const violations = lintLayoutShellHeaderChromeViolations({
      fileName: 'layout.shell.html',
      html: `<header>
  <div data-shocotte-slot="header-extras"></div>
  <div data-shocotte-slot="user-menu" class="flex items-center">
    <span class="whitespace-nowrap">ログイン</span>
  </div>
</header>`,
    });
    assert.ok(
      violations.some((line) =>
        themeImportViolationHasCode(
          line,
          'layout.header_chrome_missing_shrink',
        ),
      ),
    );
    const shrinkSlots = violations
      .filter((line) =>
        themeImportViolationHasCode(
          line,
          'layout.header_chrome_missing_shrink',
        ),
      )
      .map((line) => parseThemeImportViolation(line)?.slotId);
    assert.ok(shrinkSlots.includes('header-extras'));
    assert.ok(shrinkSlots.includes('user-menu'));
  });

  /** user-menu 内側はログイン幅を whitespace-nowrap で想定 */
  it('rejects user-menu placeholder without whitespace-nowrap in subtree', () => {
    const violations = lintLayoutShellHeaderChromeViolations({
      fileName: 'layout.shell.html',
      html: `<header>
  <div data-shocotte-slot="header-extras" class="shrink-0"></div>
  <div data-shocotte-slot="user-menu" class="flex shrink-0 items-center">
    <span class="text-sm">ログイン</span>
  </div>
</header>`,
    });
    assert.ok(
      violations.some((line) =>
        themeImportViolationHasCode(
          line,
          'layout.user_menu_placeholder_narrow',
        ),
      ),
    );
  });

  /** 契約どおりのヘッダー動的クロームは受理する */
  it('accepts header-extras and wide user-menu placeholder', () => {
    const violations = lintLayoutShellHeaderChromeViolations({
      fileName: 'layout.shell.html',
      html: `<header>
  <div data-shocotte-slot="header-extras" class="shrink-0"></div>
  <div data-shocotte-slot="user-menu" class="flex shrink-0 items-center">
    <span class="flex shrink-0 items-center whitespace-nowrap text-sm">
      <span>ログイン</span>
    </span>
  </div>
</header>`,
    });
    assert.deepEqual(violations, []);
  });
});
