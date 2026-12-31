import assert from 'node:assert/strict';
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import {
  isSiteUserMenuInsideHeader,
  validateAllThemes,
  validateLayoutHtmlStructure,
  validateSiteUserMenuPlacement,
  validateTailwindOnlyStyles,
  validateTheme,
} from '../themeValidation';
import { testFixturesDir } from './helpers/paths';
import {
  readThemeValidationLayoutFixture,
  THEMES_DIR,
} from './helpers/theme-validation-fixtures';

/**
 * 最小テーマディレクトリをフィクスチャ layout で作る
 *
 * @param themeDir 作成先ディレクトリ
 * @param slug テーマ slug
 * @param layoutFixture 使用する layout フィクスチャ名
 */
function writeMinimalTheme(
  themeDir: string,
  slug: string,
  layoutFixture: string,
): void {
  const layout = readThemeValidationLayoutFixture(layoutFixture).replaceAll(
    'theme-test',
    `theme-${slug}`,
  );

  writeFileSync(
    join(themeDir, 'theme.meta.ts'),
    `export const meta = { name: '${slug}', description: 'd', version: '1.0.0' };`,
  );
  writeFileSync(
    join(themeDir, 'index.ts'),
    `export const theme = { slug: '${slug}', meta: {}, Layout: () => null };`,
  );
  writeFileSync(join(themeDir, 'layout.tsx'), layout);
  writeFileSync(
    join(themeDir, 'tokens.css'),
    `.theme-${slug} { --shocotte-background: #fff; }`,
  );
}

describe('themeValidation bundled themes', () => {
  /** 同梱テーマはフェーズ 6 検証をすべて満たす */
  it('passes bundled default and journal themes', () => {
    const violations = validateAllThemes(THEMES_DIR);
    assert.equal(violations.length, 0, violations.join('\n'));
  });

  /** default テーマが無い themes ルートは拒否する */
  it('validateAllThemes requires default theme', () => {
    const root = mkdtempSync(join(tmpdir(), 'shocotte-themes-'));
    try {
      const slugDir = join(root, 'only');
      mkdirSync(slugDir);
      writeMinimalTheme(slugDir, 'only', 'minimal-valid.layout.fixture');
      const violations = validateAllThemes(root);
      assert.ok(violations.some((v) => v.includes('"default" is required')));
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});

describe('themeValidation tailwind-only styles', () => {
  /** inline style 属性は Tailwind 専用契約に違反する */
  it('detects inline style', () => {
    const dir = mkdtempSync(join(tmpdir(), 'shocotte-theme-'));
    try {
      writeMinimalTheme(dir, 'bad', 'inline-style.layout.fixture');
      const violations = validateTailwindOnlyStyles('bad', dir);
      assert.ok(
        violations.some((v) => v.includes('inline style')),
        violations.join('\n'),
      );
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  /** tokens.css での @theme 定義は禁止 */
  it('detects @theme in tokens.css', () => {
    const dir = mkdtempSync(join(tmpdir(), 'shocotte-theme-'));
    try {
      writeMinimalTheme(dir, 'bad', 'minimal-valid.layout.fixture');
      writeFileSync(
        join(dir, 'tokens.css'),
        '@theme { --color-background: #fff; }',
      );
      const violations = validateTailwindOnlyStyles('bad', dir);
      assert.ok(
        violations.some((v) => v.includes('must not use @theme')),
        violations.join('\n'),
      );
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  /** tokens.css 以外の CSS ファイルは禁止 */
  it('detects extra css file', () => {
    const dir = mkdtempSync(join(tmpdir(), 'shocotte-theme-'));
    try {
      writeMinimalTheme(dir, 'bad', 'minimal-valid.layout.fixture');
      writeFileSync(join(dir, 'extra.css'), '.foo {}');
      const violations = validateTailwindOnlyStyles('bad', dir);
      assert.ok(
        violations.some((v) => v.includes('only tokens.css')),
        violations.join('\n'),
      );
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  /** テーマ内の生 HTML ファイルは禁止 */
  it('detects raw html file', () => {
    const dir = mkdtempSync(join(tmpdir(), 'shocotte-theme-'));
    try {
      writeMinimalTheme(dir, 'bad', 'minimal-valid.layout.fixture');
      copyFileSync(
        join(testFixturesDir('theme-validation'), 'partial.html'),
        join(dir, 'partial.html'),
      );
      const violations = validateTheme('bad', dir);
      assert.ok(
        violations.some((v) => v.includes('raw HTML')),
        violations.join('\n'),
      );
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  /** テーマ内の cms-html-source.html も生 HTML として拒否する */
  it('rejects cms-html-source.html at theme root', () => {
    const dir = mkdtempSync(join(tmpdir(), 'shocotte-theme-'));
    try {
      writeMinimalTheme(dir, 'bad', 'minimal-valid.layout.fixture');
      writeFileSync(
        join(dir, 'cms-html-source.html'),
        '<section class="from-slate-900"></section>',
      );
      const violations = validateTheme('bad', dir);
      assert.ok(
        violations.some((v) => v.includes('raw HTML')),
        violations.join('\n'),
      );
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe('themeValidation layout structure', () => {
  /** layout.tsx は header と main を必須とする */
  it('requires header and main in layout', () => {
    const layout = readThemeValidationLayoutFixture(
      'missing-shell.layout.fixture',
    );
    const violations = validateLayoutHtmlStructure('bad', layout);
    assert.ok(violations.some((v) => v.includes('<header>')));
    assert.ok(violations.some((v) => v.includes('<main>')));
  });

  /** SiteUserMenu は header 外配置を拒否する */
  it('requires SiteUserMenu inside header', () => {
    const layout = readThemeValidationLayoutFixture(
      'usermenu-outside-header.layout.fixture',
    );
    assert.equal(isSiteUserMenuInsideHeader(layout), false);
    const violations = validateSiteUserMenuPlacement('bad', layout);
    assert.equal(violations.length, 1);
  });

  /** 管理 HTML の style 属性はテーマ契約の違反にしない */
  it('ignores inline styles in live top html', () => {
    const root = mkdtempSync(join(tmpdir(), 'shocotte-live-top-'));
    const themeDir = join(root, 'sample');
    mkdirSync(themeDir);
    try {
      writeFileSync(
        join(themeDir, 'tokens.css'),
        '.theme-sample { --shocotte-background: #fff; }',
      );
      writeFileSync(
        join(themeDir, 'cms-live-top-source.ts'),
        'export const cmsLiveTopSource = `<section style="color:red"></section>`;\n',
      );
      assert.deepEqual(validateTailwindOnlyStyles('sample', themeDir), []);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  /** header 内の SiteUserMenu は許可する */
  it('accepts SiteUserMenu inside header', () => {
    const layout = readThemeValidationLayoutFixture(
      'minimal-valid.layout.fixture',
    );
    assert.equal(isSiteUserMenuInsideHeader(layout), true);
  });
});
