import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { buildThemeBriefMarkdown } from '../../theme-import/brief';
import {
  buildImportedNavShellPreviewStyleTag,
  IMPORTED_NAV_SHELL_CSS_URI,
  IMPORTED_NAV_SHELL_PREVIEW_INSTRUCTIONS,
  readImportedNavShellCss,
  resolveImportedNavShellCssPath,
} from '../../theme-import/imported-nav-shell-preview';
import {
  buildThemeGenerationGuideMarkdown,
  readThemeImportedNavShellCssResource,
  THEME_IMPORTED_NAV_SHELL_CSS_URI,
} from '../../theme-mcp/handlers';

describe('theme-import/imported-nav-shell-preview', () => {
  /** プレビュー断片は公開 CSS ファイルとバイト一致 */
  it('reads the same bytes as public importedNavShell.css', () => {
    const fromModule = readImportedNavShellCss();
    const fromDisk = readFileSync(resolveImportedNavShellCssPath(), 'utf8');
    assert.equal(fromModule, fromDisk);
  });

  /** MCP リソースも公開 CSS と一致 */
  it('exposes identical CSS on the MCP resource', () => {
    const resource = readThemeImportedNavShellCssResource();
    assert.equal(resource.uri, THEME_IMPORTED_NAV_SHELL_CSS_URI);
    assert.equal(resource.uri, IMPORTED_NAV_SHELL_CSS_URI);
    assert.equal(resource.mimeType, 'text/css');
    assert.equal(resource.text, readImportedNavShellCss());
  });

  /** style タグは公開 CSS をそのまま包む（別デザインエンジンにしない） */
  it('wraps the public CSS in a preview style tag without rewriting rules', () => {
    const css = readImportedNavShellCss().trim();
    const tag = buildImportedNavShellPreviewStyleTag();
    assert.match(tag, /^<style data-shocotte-imported-nav-shell>/);
    assert.match(tag, /<\/style>$/);
    assert.equal(tag.includes(css), true);
    assert.equal(
      tag.includes('preview-only'),
      false,
      'must not invent preview-only CSS markers',
    );
  });

  /** ブリーフと生成ガイドにプレビュー手順がある */
  it('documents preview inclusion on brief and generation guide', () => {
    const brief = buildThemeBriefMarkdown('demo-theme');
    const guide = buildThemeGenerationGuideMarkdown();
    assert.match(brief, /imported-nav-shell\.css/);
    assert.match(guide, /imported-nav-shell\.css/);
    for (const line of IMPORTED_NAV_SHELL_PREVIEW_INSTRUCTIONS) {
      assert.equal(brief.includes(line), true, `brief missing: ${line}`);
      assert.equal(guide.includes(line), true, `guide missing: ${line}`);
    }
  });

  /** プレビュー用セレクタが公開 CSS に含まれる（部品 HTML の slot=nav） */
  it('keeps preview slot selectors in the shared public CSS', () => {
    const css = readImportedNavShellCss();
    assert.match(css, /data-shocotte-slot=['"]nav['"]/);
    assert.match(css, /data-shocotte-nav-link/);
  });
});
