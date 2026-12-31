import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  isUserMenuSlotInsideHeader,
  lintThemePartDirectory,
  lintThemePartHtml,
  listShocotteSlotIdsFromHtml,
} from '../../theme-import/lint-part-html';
import {
  parseThemeImportViolation,
  themeImportViolationHasCode,
} from '../../theme-import/violation-codes';
import {
  readThemeImportFixturePath,
  themeImportFixtureDir,
} from '../helpers/theme-import-fixtures';

describe('theme-import/lint-part-html slots', () => {
  /** data-shocotte-slot 属性を列挙する */
  it('lists slot ids from html', () => {
    const html = readThemeImportFixturePath('valid/layout.shell.html');
    const slots = listShocotteSlotIdsFromHtml(html);
    assert.ok(slots.includes('children'));
    assert.ok(slots.includes('user-menu'));
    assert.ok(slots.includes('header-extras'));
  });

  /** 有効な layout.shell は violations なし */
  it('accepts valid layout.shell fixture', () => {
    const html = readThemeImportFixturePath('valid/layout.shell.html');
    const result = lintThemePartHtml({
      slug: 'e2e-import',
      partId: 'layout.shell',
      html,
      fileName: 'layout.shell.html',
    });
    assert.equal(result.violations.length, 0, result.violations.join('\n'));
  });

  /** style 属性は error */
  it('detects inline style', () => {
    const html = readThemeImportFixturePath(
      'invalid/inline-style.layout.shell.html',
    );
    const result = lintThemePartHtml({
      slug: 'e2e-import',
      partId: 'layout.shell',
      html,
    });
    assert.ok(
      result.violations.some(
        (v) =>
          themeImportViolationHasCode(v, 'markup.inline_style_attr') ||
          themeImportViolationHasCode(v, 'markup.inline_style_jsx'),
      ),
      result.violations.join('\n'),
    );
  });

  /** user-menu スロットが header 外なら error */
  it('detects user-menu slot outside header', () => {
    const html = readThemeImportFixturePath(
      'invalid/usermenu-outside-header.layout.shell.html',
    );
    assert.equal(isUserMenuSlotInsideHeader(html), false);
    const result = lintThemePartHtml({
      slug: 'e2e-import',
      partId: 'layout.shell',
      html,
    });
    assert.ok(
      result.violations.some((v) =>
        themeImportViolationHasCode(v, 'layout.user_menu_outside_header'),
      ),
      result.violations.join('\n'),
    );
  });

  /** カタログ外スロットは error */
  it('detects unknown slot id', () => {
    const html = readThemeImportFixturePath(
      'invalid/unknown-slot.layout.shell.html',
    );
    const result = lintThemePartHtml({
      slug: 'e2e-import',
      partId: 'layout.shell',
      html,
    });
    assert.ok(
      result.violations.some((v) => {
        const payload = parseThemeImportViolation(v);
        return (
          payload?.code === 'slot.unknown' && payload.slotId === 'unknown-slot'
        );
      }),
      result.violations.join('\n'),
    );
  });

  /** children 未指定は warning */
  it('warns when required children slot is missing', () => {
    const html =
      '<div class="theme-e2e-import"><header></header><main></main></div>';
    const result = lintThemePartHtml({
      slug: 'e2e-import',
      partId: 'layout.shell',
      html,
    });
    assert.ok(
      result.warnings.some((w) => w.includes('children')),
      result.warnings.join('\n'),
    );
  });
});

describe('theme-import/lint-part-html script safety', () => {
  /** script 要素は error */
  it('detects script elements', () => {
    const html =
      '<div class="theme-e2e-import"><header></header><main data-shocotte-slot="children"></main><script>alert(1)</script></div>';
    const result = lintThemePartHtml({
      slug: 'e2e-import',
      partId: 'layout.shell',
      html,
    });
    assert.ok(
      result.violations.some((v) =>
        themeImportViolationHasCode(v, 'markup.script_element'),
      ),
      result.violations.join('\n'),
    );
  });

  /** javascript: URI とインラインイベントは error */
  it('detects javascript uri and inline event handlers', () => {
    const html =
      '<div class="theme-e2e-import"><header></header><main data-shocotte-slot="children"><a href="javascript:alert(1)" onclick="evil()">x</a></main></div>';
    const result = lintThemePartHtml({
      slug: 'e2e-import',
      partId: 'layout.shell',
      html,
    });
    assert.ok(
      result.violations.some((v) =>
        themeImportViolationHasCode(v, 'markup.javascript_uri'),
      ),
      result.violations.join('\n'),
    );
    assert.ok(
      result.violations.some((v) =>
        themeImportViolationHasCode(v, 'markup.inline_event_handler'),
      ),
      result.violations.join('\n'),
    );
  });
});

describe('theme-import/lint-part-html directory', () => {
  /** カタログ外 .html ファイルは error */
  it('rejects unknown html files in directory', () => {
    const result = lintThemePartDirectory({
      slug: 'e2e-import',
      inputDir: themeImportFixtureDir('invalid'),
    });
    assert.ok(
      result.violations.some((v) => {
        const payload = parseThemeImportViolation(v);
        return (
          payload?.code === 'file.unrecognized' &&
          payload.fileName === 'unknown-file.html'
        );
      }),
      result.violations.join('\n'),
    );
  });

  /** 有効な parts ディレクトリは violations なし */
  it('passes valid parts directory', () => {
    const result = lintThemePartDirectory({
      slug: 'e2e-import',
      inputDir: themeImportFixtureDir('valid'),
    });
    assert.equal(result.violations.length, 0, result.violations.join('\n'));
  });

  /** テスト corp の page.home は枠外本体があり製品 lint では落ちる */
  it('rejects corp page.home outside-frame markup', () => {
    const result = lintThemePartDirectory({
      slug: 'corp',
      inputDir: themeImportFixtureDir('corp'),
    });
    assert.ok(
      result.violations.some((line) =>
        themeImportViolationHasCode(line, 'top_section.outside_markup'),
      ),
      result.violations.join('\n'),
    );
  });
});

describe('theme-import/lint-part-html layout.shell placeholder', () => {
  /** layout.shell は theme-{{slug}} プレースホルダも受理する */
  it('accepts theme-{{slug}} placeholder on layout.shell import html', () => {
    const html = `<div class="theme-{{slug}} flex min-h-screen flex-col">
  <header><div data-shocotte-slot="user-menu"></div></header>
  <main data-shocotte-slot="children"></main>
</div>`;
    const result = lintThemePartHtml({
      slug: 'corp',
      partId: 'layout.shell',
      html,
    });

    assert.equal(
      result.violations.some((violation) =>
        themeImportViolationHasCode(violation, 'layout.missing_scope'),
      ),
      false,
      result.violations.join('\n'),
    );
  });
});

describe('theme-import/lint-part-html tokens', () => {
  /** 未知トークンは error */
  it('detects unknown token id', () => {
    const html = readThemeImportFixturePath(
      'invalid/unknown-token.layout.shell.html',
    );
    const result = lintThemePartHtml({
      slug: 'e2e-import',
      partId: 'layout.shell',
      html,
    });
    assert.ok(
      result.violations.some((v) =>
        themeImportViolationHasCode(v, 'token.unknown'),
      ),
      result.violations.join('\n'),
    );
  });

  /** 不正トークン値は error */
  it('detects invalid token value', () => {
    const html = readThemeImportFixturePath(
      'invalid/invalid-token-value.layout.shell.html',
    );
    const result = lintThemePartHtml({
      slug: 'e2e-import',
      partId: 'layout.shell',
      html,
    });
    assert.ok(
      result.violations.some((v) =>
        themeImportViolationHasCode(v, 'token.invalid_value'),
      ),
      result.violations.join('\n'),
    );
  });

  /** 重複トークンは error */
  it('detects duplicate token id in file', () => {
    const html = readThemeImportFixturePath(
      'invalid/duplicate-token.layout.shell.html',
    );
    const result = lintThemePartHtml({
      slug: 'e2e-import',
      partId: 'layout.shell',
      html,
    });
    assert.ok(
      result.violations.some((v) =>
        themeImportViolationHasCode(v, 'token.duplicate_in_file'),
      ),
      result.violations.join('\n'),
    );
  });
});
