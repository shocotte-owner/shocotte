import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it } from 'node:test';

import { convertThemePartHtml } from '../../theme-import/convert-part-html';
import { emitThemePackage } from '../../theme-import/emit-theme-package';
import { lintThemePartHtml } from '../../theme-import/lint-part-html';
import { themeImportViolationHasCode } from '../../theme-import/violation-codes';
import {
  buildConvertedPartsFromFixtureDir,
  readThemeImportFixturePath,
} from '../helpers/theme-import-fixtures';

describe('theme-import/convert-part-html — member pages', () => {
  /** 見出しとラッパー class を残し MemberLoginForm を差し込む */
  it('keeps chrome and inserts MemberLoginForm into empty form-view', () => {
    const html = readThemeImportFixturePath('valid/page.member-login.html');
    const jsx = convertThemePartHtml({
      slug: 'e2e-import',
      partId: 'page.member-login',
      html,
    });

    assert.match(
      jsx,
      /className="e2e-import-member-login mx-auto max-w-sm space-y-4"/,
    );
    assert.match(jsx, /会員ログイン/);
    assert.match(jsx, /<MemberLoginForm hideTitle \/>/);
    assert.doesNotMatch(jsx, /form-part-row/);
    assert.doesNotMatch(jsx, /memberLogin\(/);
  });

  /** マイページはラッパー 1 スロットと MemberAccountPage だけ */
  it('inserts MemberAccountPage without list-map', () => {
    const html = readThemeImportFixturePath('valid/page.member-account.html');
    const jsx = convertThemePartHtml({
      slug: 'e2e-import',
      partId: 'page.member-account',
      html,
    });

    assert.match(jsx, /className="e2e-import-member-account/);
    assert.match(jsx, /<MemberAccountPage hideTitle \/>/);
    assert.doesNotMatch(jsx, /articles\.data\.map/);
  });

  /** form-view ラッパーの <form> は <div> に正規化する（二重ネスト防止） */
  it('normalizes form wrapper around form-view to div on convert', () => {
    const html = `<div class="mx-auto max-w-md px-4 py-20">
  <header><h1>ログイン</h1></header>
  <form class="mt-12 border-t border-border pt-10">
    <div data-shocotte-slot="form-view"></div>
  </form>
</div>`;
    const jsx = convertThemePartHtml({
      slug: 'folio',
      partId: 'page.member-login',
      html,
    });

    assert.match(jsx, /<div className="mt-12 border-t border-border pt-10">/);
    assert.doesNotMatch(jsx, /<form/);
    assert.match(jsx, /<MemberLoginForm hideTitle \/>/);
  });
});

describe('theme-import/lint-part-html — member pages', () => {
  /** 会員部品で form-part-row は未知スロットとして拒否する */
  it('rejects form-part-row slot on page.member-login', () => {
    const html = `<div class="space-y-4">
  <div data-shocotte-slot="form-view">
    <div data-shocotte-slot="form-part-row"></div>
  </div>
</div>`;
    const result = lintThemePartHtml({
      slug: 'e2e-import',
      partId: 'page.member-login',
      html,
    });
    assert.ok(
      result.violations.some((v) =>
        themeImportViolationHasCode(v, 'slot.unknown'),
      ),
      result.violations.join('\n'),
    );
  });

  /** 会員部品で articles スロットは拒否する */
  it('rejects articles slot on page.member-account', () => {
    const html =
      '<div><ul data-shocotte-slot="articles"></ul><div data-shocotte-slot="form-view"></div></div>';
    const result = lintThemePartHtml({
      slug: 'e2e-import',
      partId: 'page.member-account',
      html,
    });
    assert.ok(
      result.violations.some((v) =>
        themeImportViolationHasCode(v, 'slot.unknown'),
      ),
      result.violations.join('\n'),
    );
  });

  /** form-view を <form> で包む部品 HTML は lint で拒否する */
  it('rejects form wrapper around form-view on page.member-login', () => {
    const html = `<form class="mt-12">
  <div data-shocotte-slot="form-view"></div>
</form>`;
    const result = lintThemePartHtml({
      slug: 'folio',
      partId: 'page.member-login',
      html,
    });
    assert.ok(
      result.violations.some((v) =>
        themeImportViolationHasCode(v, 'member.form_view_form_wrapper'),
      ),
      result.violations.join('\n'),
    );
  });
});

describe('theme-import/emit-theme-package — member pages optional', () => {
  /** ログイン部品だけでも memberPages.login を書き、他キーは省略する */
  it('emits only provided member page keys', () => {
    const outputRoot = mkdtempSync(join(tmpdir(), 'shocotte-member-emit-'));

    try {
      const layoutHtml = readThemeImportFixturePath('valid/layout.shell.html');
      const loginHtml = readThemeImportFixturePath(
        'valid/page.member-login.html',
      );
      emitThemePackage({
        slug: 'e2e-import',
        outputRoot,
        convertedParts: {
          'layout.shell': convertThemePartHtml({
            slug: 'e2e-import',
            partId: 'layout.shell',
            html: layoutHtml,
          }),
          'page.member-login': convertThemePartHtml({
            slug: 'e2e-import',
            partId: 'page.member-login',
            html: loginHtml,
          }),
        },
        meta: {
          name: 'E2E Import',
          description: 'member optional',
        },
      });

      const themeDir = join(outputRoot, 'e2e-import');
      const indexSource = readFileSync(join(themeDir, 'index.ts'), 'utf8');
      assert.match(indexSource, /memberPages: \{/);
      assert.match(indexSource, /login: E2eImportMemberLoginPage/);
      assert.doesNotMatch(indexSource, /register:/);
      assert.doesNotMatch(indexSource, /account:/);
    } finally {
      rmSync(outputRoot, { recursive: true, force: true });
    }
  });

  /** 会員部品が無いときは memberPages を出さない */
  it('omits memberPages when no member parts are provided', () => {
    const outputRoot = mkdtempSync(join(tmpdir(), 'shocotte-member-omit-'));

    try {
      const layoutHtml = readThemeImportFixturePath('valid/layout.shell.html');
      emitThemePackage({
        slug: 'e2e-import',
        outputRoot,
        convertedParts: {
          'layout.shell': convertThemePartHtml({
            slug: 'e2e-import',
            partId: 'layout.shell',
            html: layoutHtml,
          }),
        },
        meta: {
          name: 'E2E Import',
          description: 'no member',
        },
      });

      const indexSource = readFileSync(
        join(outputRoot, 'e2e-import', 'index.ts'),
        'utf8',
      );
      assert.doesNotMatch(indexSource, /memberPages/);
    } finally {
      rmSync(outputRoot, { recursive: true, force: true });
    }
  });

  /** valid フィクスチャの会員 HTML は index の memberPages に載る */
  it('emits all member pages from the valid fixture directory', () => {
    const outputRoot = mkdtempSync(join(tmpdir(), 'shocotte-member-valid-'));

    try {
      emitThemePackage({
        slug: 'e2e-import',
        outputRoot,
        convertedParts: buildConvertedPartsFromFixtureDir(
          'e2e-import',
          'valid',
        ),
        meta: {
          name: 'E2E Import',
          description: 'valid member',
        },
      });

      const themeDir = join(outputRoot, 'e2e-import');
      const indexSource = readFileSync(join(themeDir, 'index.ts'), 'utf8');
      assert.ok(existsSync(join(themeDir, 'pages/MemberLoginPage.tsx')));
      assert.ok(existsSync(join(themeDir, 'pages/MemberAccountPage.tsx')));
      assert.match(indexSource, /login: E2eImportMemberLoginPage/);
      assert.match(indexSource, /account: E2eImportMemberAccountPage/);
      assert.match(
        readFileSync(join(themeDir, 'pages/MemberLoginPage.tsx'), 'utf8'),
        /MemberLoginForm hideTitle/,
      );
    } finally {
      rmSync(outputRoot, { recursive: true, force: true });
    }
  });
});
