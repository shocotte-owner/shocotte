import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import {
  discoverRegisteredThemes,
  discoverThemeSlugs,
  isSlugRegistered,
} from '../../theme-registry/discover';

/** 最小テーマディレクトリを作る */
function writeMinimalTheme(
  themesDir: string,
  slug: string,
  meta: { name: string; description: string; version: string },
): void {
  const themeDir = join(themesDir, slug);
  mkdirSync(themeDir, { recursive: true });
  writeFileSync(
    join(themeDir, 'theme.meta.ts'),
    `export const meta = { name: '${meta.name}', description: '${meta.description}', version: '${meta.version}' };`,
  );
  writeFileSync(join(themeDir, 'index.ts'), 'export {}');
  writeFileSync(join(themeDir, 'layout.tsx'), 'export {}');
  writeFileSync(join(themeDir, 'tokens.css'), '/* tokens */');
}

describe('theme-registry/discover', () => {
  /** 実 themes ディレクトリに default が含まれる */
  it('discovers bundled default theme from repo themes dir', () => {
    const themes = discoverRegisteredThemes();
    assert.ok(themes.some((theme) => theme.slug === 'default'));
    assert.equal(
      themes.find((theme) => theme.slug === 'default')?.origin,
      'builtin',
    );
  });

  /** 必須ファイル欠如のディレクトリは厳格モードで例外 */
  it('discoverThemeSlugs throws when required files are missing', () => {
    const root = mkdtempSync(join(tmpdir(), 'shocotte-themes-'));
    mkdirSync(join(root, 'broken'));

    assert.throws(() => discoverThemeSlugs(root), /missing required files/i);
  });

  /** 不完全ディレクトリは discoverRegisteredThemes の厳格走査で除外されない（例外） */
  it('discoverRegisteredThemes uses strict slug discovery', () => {
    const root = mkdtempSync(join(tmpdir(), 'shocotte-themes-'));
    writeMinimalTheme(root, 'custom-corp', {
      name: 'Corp',
      description: 'Custom',
      version: '1.0.0',
    });

    const themes = discoverRegisteredThemes(root);
    assert.equal(themes.length, 1);
    assert.equal(themes[0]?.slug, 'custom-corp');
    assert.equal(themes[0]?.origin, 'custom');
  });

  /** isSlugRegistered は一覧ベースで判定する */
  it('isSlugRegistered matches slug in theme list', () => {
    const themes = discoverRegisteredThemes();
    assert.equal(isSlugRegistered('default', themes), true);
    assert.equal(isSlugRegistered('not-a-theme-slug-xyz', themes), false);
  });
});
