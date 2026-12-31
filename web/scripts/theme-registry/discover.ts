/**
 * web/src/themes/ から登録済みテーマを発見する
 */
import { THEME_IMPORT_RESERVED_SLUGS } from '@/lib/themeImportSlug';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { isBuiltinThemeSlug } from './builtin-slugs';

const RESERVED_SLUGS = THEME_IMPORT_RESERVED_SLUGS;

const REQUIRED_THEME_FILES = [
  'theme.meta.ts',
  'index.ts',
  'layout.tsx',
  'tokens.css',
] as const;

let cachedDefaultThemesDir: string | null = null;

/**
 * 既定の themes ルートを解決する
 */
export function resolveDefaultThemesDir(): string {
  if (cachedDefaultThemesDir !== null) {
    return cachedDefaultThemesDir;
  }

  const moduleDir = import.meta.dirname;
  const projectRoot =
    typeof moduleDir === 'string' ? resolve(moduleDir, '../..') : process.cwd();

  cachedDefaultThemesDir = join(projectRoot, 'src/themes');
  return cachedDefaultThemesDir;
}

/** theme.meta.ts から読み取る表示メタ情報 */
export interface ThemeMeta {
  name: string;
  description: string;
  coversMember: boolean;
  coversEc: boolean;
  version: string;
}

/** 登録済みテーマの origin */
export type RegisteredThemeOrigin = 'builtin' | 'custom';

/** 登録済みテーマ 1 件 */
export interface RegisteredThemeEntry {
  slug: string;
  name: string;
  description: string;
  coversMember: boolean;
  coversEc: boolean;
  version: string;
  origin: RegisteredThemeOrigin;
}

/**
 * theme.meta.ts から name / description / covers* / version を抽出する
 *
 * @param filePath theme.meta.ts の絶対パス
 */
export function parseThemeMeta(filePath: string): ThemeMeta {
  const content = readFileSync(filePath, 'utf8');
  const name = content.match(/name:\s*['"]([^'"]+)['"]/)?.[1];
  const description =
    content.match(/description:\s*['"]([^'"]*)['"]/)?.[1] ?? '';
  const coversMember =
    content.match(/coversMember:\s*(true|false)/)?.[1] === 'true';
  const coversEc = content.match(/coversEc:\s*(true|false)/)?.[1] === 'true';
  const version = content.match(/version:\s*['"]([^'"]+)['"]/)?.[1];

  if (!name || !version) {
    throw new Error(
      `${filePath}: theme.meta.ts must export name and version strings`,
    );
  }

  return { name, description, coversMember, coversEc, version };
}

/**
 * テーマ slug 一覧を themes/ から収集する（厳格: 必須ファイル欠如は例外）
 *
 * @param themesDir themes ルート
 */
export function discoverThemeSlugs(themesDir?: string): string[] {
  const resolvedThemesDir = themesDir ?? resolveDefaultThemesDir();

  if (!existsSync(resolvedThemesDir)) {
    throw new Error(`Themes directory does not exist: ${resolvedThemesDir}`);
  }

  const entries = readdirSync(resolvedThemesDir, { withFileTypes: true });
  const slugs: string[] = [];

  for (const entry of entries) {
    if (!entry.isDirectory()) {
      continue;
    }

    const slug = entry.name;
    if (RESERVED_SLUGS.has(slug)) {
      continue;
    }

    const themeDir = join(resolvedThemesDir, slug);
    const missing = REQUIRED_THEME_FILES.filter(
      (file) => !existsSync(join(themeDir, file)),
    );

    if (missing.length > 0) {
      throw new Error(
        `Theme "${slug}" is missing required files: ${missing.join(', ')}`,
      );
    }

    slugs.push(slug);
  }

  slugs.sort();

  return slugs;
}

/**
 * 登録済みテーマ一覧を返す（ランタイム API / MCP 用）
 *
 * @param themesDir themes ルート
 */
export function discoverRegisteredThemes(
  themesDir?: string,
): RegisteredThemeEntry[] {
  const resolvedThemesDir = themesDir ?? resolveDefaultThemesDir();
  const slugs = discoverThemeSlugs(resolvedThemesDir);

  return slugs.map((slug) => {
    const meta = parseThemeMeta(join(resolvedThemesDir, slug, 'theme.meta.ts'));

    return {
      slug,
      ...meta,
      origin: isBuiltinThemeSlug(slug) ? 'builtin' : 'custom',
    };
  });
}

/**
 * slug が登録済み一覧に含まれるか
 *
 * @param slug テーマ識別子
 * @param themes 登録済み一覧
 */
export function isSlugRegistered(
  slug: string,
  themes: readonly RegisteredThemeEntry[],
): boolean {
  return themes.some((theme) => theme.slug === slug);
}

/**
 * 登録済み slug に一致するエントリを返す
 *
 * @param slug テーマ識別子
 * @param themes 登録済み一覧
 */
export function findRegisteredTheme(
  slug: string,
  themes: readonly RegisteredThemeEntry[],
): RegisteredThemeEntry | undefined {
  return themes.find((theme) => theme.slug === slug);
}
