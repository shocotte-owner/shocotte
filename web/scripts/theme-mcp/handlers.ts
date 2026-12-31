/**
 * Shocotte テーマ MCP のリソース・ツール実装（テスト可能な純関数を含む）
 */
import {
  assertValidThemeGenerationSlug,
  buildThemeBriefMarkdown,
  themeScopeClassFromSlug,
} from '../theme-import/brief';
import type { ThemePartId } from '../theme-import/catalog';
import {
  serializeThemeCatalog,
  serializeThemeCatalogForSlug,
} from '../theme-import/catalog-serialize';
import {
  IMPORTED_NAV_SHELL_CSS_URI,
  readImportedNavShellCss,
} from '../theme-import/imported-nav-shell-preview';
import { lintThemePartHtml } from '../theme-import/lint-part-html';
import {
  buildThemeImportManifestJson,
  buildThemeImportManifestSample,
  THEME_IMPORT_MANIFEST_FILE_NAME,
} from '../theme-import/manifest';
import {
  discoverRegisteredThemes,
  type RegisteredThemeEntry,
} from '../theme-registry/discover';
import { buildThemeGenerationGuideMarkdown } from './generation-guide';

export { buildThemeGenerationGuideMarkdown } from './generation-guide';
export {
  checkThemeGenerationReadiness,
  type ThemeGenerationReadinessResult,
} from './generation-readiness';

/** カタログリソース URI */
export const THEME_CATALOG_URI = 'shocotte://theme/catalog';

/** 登録済みテーマ一覧リソース URI */
export const THEME_REGISTERED_URI = 'shocotte://theme/registered';

/** 生成前ガイドリソース URI */
export const THEME_GENERATION_GUIDE_URI = 'shocotte://theme/generation-guide';

/** 取込後 nav shell CSS（プレビュー用・公開と同一） */
export const THEME_IMPORTED_NAV_SHELL_CSS_URI = IMPORTED_NAV_SHELL_CSS_URI;

/** ブリーフリソース URI プレフィックス */
export const THEME_BRIEF_URI_PREFIX = 'shocotte://theme/brief/';

/** MCP リソース読み取り結果の 1 件 */
export interface ThemeMcpResourceContent {
  uri: string;
  mimeType: string;
  text: string;
}

/**
 * ブリーフ URI から slug を取り出し検証する
 *
 * @param uri リソース URI
 */
export function parseBriefSlugFromUri(uri: string): string {
  if (!uri.startsWith(THEME_BRIEF_URI_PREFIX)) {
    throw new Error(`Unsupported brief URI: ${uri}`);
  }

  const slug = uri.slice(THEME_BRIEF_URI_PREFIX.length);
  if (slug === '') {
    throw new Error('Theme slug must not be empty');
  }

  assertValidThemeGenerationSlug(slug, listRegisteredThemesForMcp());

  return slug;
}

/**
 * 登録済みテーマ一覧を返す
 */
export function listRegisteredThemesForMcp(): RegisteredThemeEntry[] {
  return discoverRegisteredThemes();
}

/**
 * 登録済みテーマ JSON リソースを返す
 */
export function readRegisteredThemesResource(): ThemeMcpResourceContent {
  const themes = listRegisteredThemesForMcp();

  return {
    uri: THEME_REGISTERED_URI,
    mimeType: 'application/json',
    text: JSON.stringify({ themes }, null, 2),
  };
}

/**
 * テーマ部品カタログ JSON リソースを返す
 */
export function readThemeCatalogResource(): ThemeMcpResourceContent {
  const catalog = serializeThemeCatalog();
  const registeredThemes = listRegisteredThemesForMcp();

  return {
    uri: THEME_CATALOG_URI,
    mimeType: 'application/json',
    text: JSON.stringify(
      {
        ...catalog,
        registeredThemes,
        aiWorkflow: {
          firstStep:
            'Call list_registered_themes or check_theme_generation_readiness (omit slug if unknown). Show registeredSlugs to the human and ask for a slug NOT in that list. Do NOT guess or invent slugs.',
          requiredOutputFiles: [
            THEME_IMPORT_MANIFEST_FILE_NAME,
            'layout.shell.html',
          ],
        },
      },
      null,
      2,
    ),
  };
}

/**
 * テーマ生成前ガイド（slug 不要）を返す
 */
export function readThemeGenerationGuideResource(): ThemeMcpResourceContent {
  return {
    uri: THEME_GENERATION_GUIDE_URI,
    mimeType: 'text/markdown',
    text: buildThemeGenerationGuideMarkdown(),
  };
}

/**
 * 公開と同じ取込後 nav shell CSS（プレビュー HTML 用）
 */
export function readThemeImportedNavShellCssResource(): ThemeMcpResourceContent {
  return {
    uri: THEME_IMPORTED_NAV_SHELL_CSS_URI,
    mimeType: 'text/css',
    text: readImportedNavShellCss(),
  };
}

/**
 * 指定 slug のテーマブリーフ Markdown リソースを返す
 *
 * @param slug テーマ slug
 */
export function readThemeBriefResource(slug: string): ThemeMcpResourceContent {
  const registeredThemes = listRegisteredThemesForMcp();
  assertValidThemeGenerationSlug(slug, registeredThemes);
  const markdown = buildThemeBriefMarkdown(slug);

  return {
    uri: `${THEME_BRIEF_URI_PREFIX}${slug}`,
    mimeType: 'text/markdown',
    text: markdown,
  };
}

/** fetch_theme_conversion_context の戻り値 */
export interface ThemeConversionContext {
  slug: string;
  themeScopeClass: string;
  adminImportSlugNote: string;
  manifestFileName: typeof THEME_IMPORT_MANIFEST_FILE_NAME;
  manifestExample: string;
  catalog: ReturnType<typeof serializeThemeCatalogForSlug>;
  briefMarkdown: string;
}

/**
 * 変換コンテキスト（カタログ + ブリーフ）を返す
 *
 * @param slug テーマ slug
 */
export function fetchThemeConversionContext(
  slug: string,
): ThemeConversionContext {
  const registeredThemes = listRegisteredThemesForMcp();
  assertValidThemeGenerationSlug(slug, registeredThemes);
  const themeScopeClass = themeScopeClassFromSlug(slug);

  return {
    slug,
    themeScopeClass,
    adminImportSlugNote:
      '管理画面「部品 HTML からテーマを取り込む」は theme.import.meta.json の識別子を自動読み込みします。メタ・lint・layout.shell の theme-* クラスはすべてこの slug と一致させること。',
    manifestFileName: THEME_IMPORT_MANIFEST_FILE_NAME,
    manifestExample: buildThemeImportManifestJson(
      buildThemeImportManifestSample(slug, '（表示名）'),
    ).trimEnd(),
    catalog: serializeThemeCatalogForSlug(slug),
    briefMarkdown: buildThemeBriefMarkdown(slug),
  };
}

/** lint_theme_part_html MCP ツールの戻り値 */
export interface ThemePartLintMcpResult {
  slug: string;
  expectedThemeScopeClass: string;
  violations: string[];
  warnings: string[];
}

/**
 * 部品 HTML を lint する
 *
 * @param options slug・部品 ID・HTML
 */
export function lintThemePartHtmlForMcp(options: {
  slug: string;
  partId: string;
  html: string;
}): ThemePartLintMcpResult {
  assertValidThemeGenerationSlug(options.slug, listRegisteredThemesForMcp());

  const result = lintThemePartHtml({
    slug: options.slug,
    partId: options.partId as ThemePartId,
    html: options.html,
  });

  return {
    slug: options.slug,
    expectedThemeScopeClass: themeScopeClassFromSlug(options.slug),
    violations: result.violations,
    warnings: result.warnings,
  };
}
