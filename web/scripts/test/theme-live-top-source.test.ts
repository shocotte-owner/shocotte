import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import {
  collectBuiltCssClassViolations,
  validateImportedThemeRenderClasses,
} from '../theme-render-classes';

describe('live top html stays outside the theme contract', () => {
  /** 管理 HTML の class は cms-html-source の不足にしない */
  it('does not require live top classes in cms-html-source', () => {
    const root = mkdtempSync(join(tmpdir(), 'shocotte-live-top-'));
    try {
      const themeDir = join(root, 'sample');
      mkdirSync(themeDir);
      writeFileSync(
        join(themeDir, 'layout.tsx'),
        `export function Layout() {
  return (
    <div className='theme-sample'>
      <header>
        <SiteUserMenu />
      </header>
      <main>{null}</main>
    </div>
  );
}
`,
      );
      writeFileSync(
        join(themeDir, 'cms-html-source.ts'),
        'export const cmsHtmlSource = `<div class="theme-sample"></div>`;\n',
      );
      writeFileSync(
        join(themeDir, 'cms-live-top-source.ts'),
        'export const cmsLiveTopSource = `<section class="only-live-top"></section>`;\n',
      );
      assert.deepEqual(
        validateImportedThemeRenderClasses('sample', themeDir),
        [],
      );
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  /** 管理 HTML の class が生成 CSS に無いと失敗する */
  it('fails when a live top class is missing from built CSS', () => {
    const root = mkdtempSync(join(tmpdir(), 'shocotte-live-top-css-'));
    try {
      const themeDir = join(root, 'sample');
      mkdirSync(themeDir);
      writeFileSync(
        join(themeDir, 'cms-html-source.ts'),
        'export const cmsHtmlSource = `<div class="hidden"></div>`;\n',
      );
      writeFileSync(
        join(themeDir, 'cms-live-top-source.ts'),
        'export const cmsLiveTopSource = `<section class="only-live-top"></section>`;\n',
      );
      const missing = collectBuiltCssClassViolations(
        root,
        '.hidden{display:none}',
      );
      assert.ok(
        missing.some((violation) =>
          violation.includes('class "only-live-top"'),
        ),
        missing.join('\n'),
      );
      assert.equal(
        missing.some((violation) => violation.includes('class "hidden"')),
        false,
      );
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
