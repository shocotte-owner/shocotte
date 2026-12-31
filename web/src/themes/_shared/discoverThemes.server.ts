import 'server-only';

import { THEME_IMPORT_RESERVED_SLUGS } from '@/lib/themeImportSlug';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const RESERVED_SLUGS = THEME_IMPORT_RESERVED_SLUGS;

const REQUIRED_THEME_FILES = [
  'theme.meta.ts',
  'index.ts',
  'layout.tsx',
  'tokens.css',
] as const;

let cachedSlugs: string[] | null = null;

/**
 * themes ルートの絶対パス（Next の cwd = web/）
 */
function resolveThemesDir(): string {
  return join(process.cwd(), 'src/themes');
}

/**
 * web/src/themes/ から登録済み slug 一覧を返す
 */
export function discoverRuntimeThemeSlugs(): string[] {
  if (cachedSlugs !== null) {
    return cachedSlugs;
  }

  const themesDir = resolveThemesDir();
  if (!existsSync(themesDir)) {
    cachedSlugs = [];

    return cachedSlugs;
  }

  const slugs: string[] = [];

  for (const entry of readdirSync(themesDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) {
      continue;
    }

    const slug = entry.name;
    if (RESERVED_SLUGS.has(slug)) {
      continue;
    }

    const themeDir = join(themesDir, slug);
    const hasRequired = REQUIRED_THEME_FILES.every((file) =>
      existsSync(join(themeDir, file)),
    );

    if (!hasRequired) {
      continue;
    }

    slugs.push(slug);
  }

  slugs.sort();
  cachedSlugs = slugs;

  return cachedSlugs;
}

/**
 * ランタイム走査で slug が登録済みか
 *
 * @param slug テーマ識別子
 */
export function isRuntimeRegisteredThemeSlug(slug: string): boolean {
  return discoverRuntimeThemeSlugs().includes(slug);
}

/**
 * テスト用にランタイムキャッシュを破棄する
 */
export function clearRuntimeThemeSlugCache(): void {
  cachedSlugs = null;
}
