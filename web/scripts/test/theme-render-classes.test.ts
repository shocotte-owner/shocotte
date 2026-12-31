import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import {
  builtCssContainsClass,
  classesMissingFromBuiltCss,
  collectBuiltCssClassViolations,
  escapeTailwindClassForCss,
  validateImportedThemeRenderClasses,
} from '../theme-render-classes';
import { THEMES_DIR } from './helpers/theme-validation-fixtures';

/**
 * 取込テーマの最小ディレクトリを作る
 *
 * @param themeDir 作成先
 * @param slug テーマ slug
 * @param layoutClassName layout の className
 * @param cmsHtml cms-html-source の HTML
 */
function writeImportedTheme(
  themeDir: string,
  slug: string,
  layoutClassName: string,
  cmsHtml: string,
): void {
  writeFileSync(
    join(themeDir, 'theme.meta.ts'),
    `export const meta = { name: '${slug}', description: 'd', version: '1.0.0' };`,
  );
  writeFileSync(
    join(themeDir, 'index.ts'),
    `export const theme = { slug: '${slug}', meta: {}, Layout: () => null };`,
  );
  writeFileSync(
    join(themeDir, 'layout.tsx'),
    `export function Layout() {
  return (
    <div className='theme-${slug}'>
      <header className='${layoutClassName}'>
        <SiteUserMenu />
      </header>
      <main>{null}</main>
    </div>
  );
}
`,
  );
  writeFileSync(
    join(themeDir, 'tokens.css'),
    `.theme-${slug} { --shocotte-background: #fff; }`,
  );
  writeFileSync(
    join(themeDir, 'cms-html-source.ts'),
    `export const cmsHtmlSource = \`${cmsHtml}\`;\n`,
  );
}

describe('theme render classes', () => {
  /** バリアントと任意値は生成 CSS のエスケープ形にする */
  it('escapes variants and arbitrary values for built CSS', () => {
    assert.equal(escapeTailwindClassForCss('md:flex'), 'md\\:flex');
    assert.equal(escapeTailwindClassForCss('bg-muted/30'), 'bg-muted\\/30');
    assert.equal(
      escapeTailwindClassForCss('tracking-[0.12em]'),
      'tracking-\\[0\\.12em\\]',
    );
  });

  /** flex は flex-col に吸われない */
  it('matches a utility selector without consuming a longer class', () => {
    const css =
      '.flex{display:flex}.flex-col{flex-direction:column}.md\\:flex{display:flex}';
    assert.equal(builtCssContainsClass(css, 'flex'), true);
    assert.equal(builtCssContainsClass(css, 'flex-col'), true);
    assert.equal(builtCssContainsClass(css, 'md:flex'), true);
    assert.equal(builtCssContainsClass(css, 'hidden'), false);
    assert.equal(
      builtCssContainsClass('.hover\\:underline:hover', 'hover:underline'),
      true,
    );
    assert.equal(
      builtCssContainsClass(
        '.group-hover\\:text-accent:is(:where(.group):hover *)',
        'group',
      ),
      true,
    );
    assert.equal(
      builtCssContainsClass(
        '.aria-\\[current\\=page\\]\\:bg-foreground[aria-current=page]',
        'aria-[current=page]:bg-foreground',
      ),
      true,
    );
  });

  /** group / peer マーカーは生成 CSS に無くても不足扱いにしない */
  it('does not treat bare group and peer markers as missing utilities', () => {
    assert.deepEqual(
      classesMissingFromBuiltCss(
        'export const cmsHtmlSource = `<div class="group peer group/card only-x"></div>`;',
        '.flex{display:flex}',
      ),
      ['only-x'],
    );
  });
});

describe('imported theme class contract', () => {
  /** 描画 class が cms-html-source に無い取込テーマは失敗する */
  it('fails when a rendered static class is missing from cms-html-source', () => {
    const root = mkdtempSync(join(tmpdir(), 'shocotte-render-class-'));
    try {
      const themeDir = join(root, 'sample');
      mkdirSync(themeDir);
      writeImportedTheme(
        themeDir,
        'sample',
        'border border-dashed bg-muted/30',
        '<div class="theme-sample"></div>',
      );
      const violations = validateImportedThemeRenderClasses('sample', themeDir);
      assert.ok(
        violations.some((violation) =>
          violation.includes('static class "border-dashed"'),
        ),
        violations.join('\n'),
      );
      assert.ok(
        violations.some((violation) =>
          violation.includes('static class "border"'),
        ),
        violations.join('\n'),
      );
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  /** 追えない className は失敗する */
  it('fails when className cannot be resolved statically', () => {
    const root = mkdtempSync(join(tmpdir(), 'shocotte-render-class-'));
    try {
      const themeDir = join(root, 'sample');
      mkdirSync(themeDir);
      writeImportedTheme(
        themeDir,
        'sample',
        'px-4',
        '<div class="theme-sample px-4"></div>',
      );
      writeFileSync(
        join(themeDir, 'layout.tsx'),
        `export function Layout({ className }: { className: string }) {
  return (
    <div className='theme-sample'>
      <header className={className}>
        <SiteUserMenu />
      </header>
      <main>{null}</main>
    </div>
  );
}
`,
      );
      const violations = validateImportedThemeRenderClasses('sample', themeDir);
      assert.ok(
        violations.some((violation) =>
          violation.includes('cannot be resolved statically'),
        ),
        violations.join('\n'),
      );
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});

describe('class strings passed from an imported theme', () => {
  /** テーマから渡す class 文字列も cms-html-source に必要 */
  it('requires class strings passed to a component', () => {
    const root = mkdtempSync(join(tmpdir(), 'shocotte-render-class-'));
    try {
      const themeDir = join(root, 'sample');
      mkdirSync(themeDir);
      writeImportedTheme(
        themeDir,
        'sample',
        'px-4',
        '<header class="px-4"></header>',
      );
      writeFileSync(
        join(themeDir, 'layout.tsx'),
        `export function Layout() {
  return (
    <div className='theme-sample'>
      <header>
        <SiteUserMenu />
        <ImportedSiteNav linkClassName='text-sm font-medium' />
      </header>
      <main>{null}</main>
    </div>
  );
}
`,
      );
      const violations = validateImportedThemeRenderClasses('sample', themeDir);
      assert.ok(
        violations.some((violation) =>
          violation.includes('static class "text-sm"'),
        ),
        violations.join('\n'),
      );
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});

describe('built theme css contract', () => {
  /** 内蔵テーマは取込契約の検査をしない */
  it('does not apply the imported-theme class contract to builtin themes', () => {
    assert.deepEqual(
      validateImportedThemeRenderClasses(
        'default',
        join(THEMES_DIR, 'default'),
      ),
      [],
    );
    assert.deepEqual(
      validateImportedThemeRenderClasses(
        'journal',
        join(THEMES_DIR, 'journal'),
      ),
      [],
    );
  });

  /** 生成 CSS に class が無いと失敗する。内蔵テーマの class 不足では失敗しない */
  it('fails the built CSS check only for imported themes', () => {
    const root = mkdtempSync(join(tmpdir(), 'shocotte-built-css-'));
    try {
      const imported = join(root, 'sample');
      const builtin = join(root, 'journal');
      mkdirSync(imported);
      mkdirSync(builtin);
      writeImportedTheme(
        imported,
        'sample',
        'hidden',
        '<div class="hidden sticky flex theme-sample"></div>',
      );
      writeFileSync(
        join(builtin, 'cms-html-source.ts'),
        'export const cmsHtmlSource = `<div class="only-journal"></div>`;\n',
      );
      const missing = collectBuiltCssClassViolations(
        root,
        '.hidden{display:none}.sticky{position:sticky}',
      );
      assert.ok(
        missing.some((violation) => violation.includes('class "flex"')),
        missing.join('\n'),
      );
      assert.equal(
        missing.some((violation) => violation.includes('only-journal')),
        false,
      );
      const present = collectBuiltCssClassViolations(
        root,
        '.hidden{display:none}.sticky{position:sticky}.flex{display:flex}.theme-sample{}',
      );
      assert.deepEqual(present, []);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
