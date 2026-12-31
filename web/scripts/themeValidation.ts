/**
 * テーマパッケージの契約違反検証（フェーズ 2 + 6）。
 */
import { THEME_IMPORT_RESERVED_SLUGS } from '@/lib/themeImportSlug';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { CMS_LIVE_TOP_SOURCE_FILE_NAME } from './theme-import/extract-cms-html-source';
import { validateImportedThemeRenderClasses } from './theme-render-classes';

export const RESERVED_SLUGS = THEME_IMPORT_RESERVED_SLUGS;

export const REQUIRED_FILES = [
  'theme.meta.ts',
  'index.ts',
  'layout.tsx',
  'tokens.css',
] as const;

const SOURCE_EXTENSIONS = new Set(['ts', 'tsx']);

/** 検証エラーを収集する */
export class ThemeValidationError extends Error {
  /**
   * 検証違反一覧で例外を組み立てる
   *
   * @param violations 検出した違反メッセージ一覧
   */
  constructor(readonly violations: string[]) {
    super(violations.join('\n'));
    this.name = 'ThemeValidationError';
  }
}

/** index.ts の theme.slug を抽出する */
export function readThemeSlugFromIndex(themeDir: string, slug: string): string {
  const indexPath = join(themeDir, 'index.ts');
  const content = readFileSync(indexPath, 'utf8');
  const match = content.match(/slug:\s*['"]([^'"]+)['"]/);

  if (!match?.[1]) {
    throw new ThemeValidationError([
      `Theme "${slug}": index.ts must set theme.slug to a string literal`,
    ]);
  }

  return match[1];
}

/** ディレクトリ配下の ts/tsx を再帰列挙する */
export function listThemeSourceFiles(themeDir: string): string[] {
  const files: string[] = [];

  /** ディレクトリを再帰走査して ts/tsx を収集する */
  function walk(dir: string): void {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const fullPath = join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(fullPath);
        continue;
      }

      const extension = entry.name.split('.').pop() ?? '';
      if (
        SOURCE_EXTENSIONS.has(extension) &&
        entry.name !== CMS_LIVE_TOP_SOURCE_FILE_NAME
      ) {
        files.push(fullPath);
      }
    }
  }

  walk(themeDir);
  return files;
}

/** ディレクトリ配下の .css を再帰列挙する */
export function listThemeCssFiles(themeDir: string): string[] {
  const files: string[] = [];

  /** ディレクトリを再帰走査して .css を収集する */
  function walk(dir: string): void {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const fullPath = join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(fullPath);
        continue;
      }

      if (entry.name.endsWith('.css')) {
        files.push(fullPath);
      }
    }
  }

  walk(themeDir);
  return files;
}

/** JSX/TS コメントを除去する */
export function stripJsxComments(content: string): string {
  return content.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
}

/** SiteUserMenu が header 内にあるか */
export function isSiteUserMenuInsideHeader(layoutContent: string): boolean {
  const stripped = stripJsxComments(layoutContent);
  const userMenuIndex = stripped.indexOf('<SiteUserMenu');
  if (userMenuIndex === -1) {
    return true;
  }

  const headerOpen = stripped.indexOf('<header');
  const headerClose = stripped.indexOf('</header>');
  if (headerOpen === -1 || headerClose === -1 || headerClose < headerOpen) {
    return false;
  }

  return userMenuIndex > headerOpen && userMenuIndex < headerClose;
}

/**
 * マークアップ文字列のインラインスタイル違反を検出する（HTML / TSX 共通）
 *
 * @param content 検査対象の文字列
 * @param contextLabel エラーメッセージ用の文脈ラベル
 */
export function collectMarkupStyleViolations(
  content: string,
  contextLabel: string,
): string[] {
  const violations: string[] = [];

  if (/\bstyle=\{\{/.test(content)) {
    violations.push(
      `${contextLabel}: inline style={{ }} is not allowed (use Tailwind classes)`,
    );
  }

  if (/\bstyle="/.test(content) || /\bstyle='/.test(content)) {
    violations.push(
      `${contextLabel}: inline style="" is not allowed (use Tailwind classes)`,
    );
  }

  if (/<style[\s>]/.test(content)) {
    violations.push(`${contextLabel}: style elements are not allowed`);
  }

  return violations;
}

/** 1 つの CSS ファイルの Tailwind 制約違反を検出する */
function collectCssFileViolations(
  slug: string,
  themeDir: string,
  cssPath: string,
): string[] {
  const violations: string[] = [];
  const relativePath = relative(themeDir, cssPath);

  if (relativePath !== 'tokens.css') {
    violations.push(
      `Theme "${slug}": only tokens.css is allowed as a CSS file (found ${relativePath})`,
    );
    return violations;
  }

  const cssContent = readFileSync(cssPath, 'utf8');
  if (/@theme\b/.test(cssContent)) {
    violations.push(
      `Theme "${slug}": tokens.css must not use @theme (set --shocotte-* on .theme-${slug}; see themes/_shared/semantic-tokens.css)`,
    );
  }

  return violations;
}

/** 1 つの TS/TSX ソースのインラインスタイル違反を検出する */
function collectSourceStyleViolations(
  slug: string,
  themeDir: string,
  sourcePath: string,
): string[] {
  const violations: string[] = [];
  const relativePath = relative(themeDir, sourcePath);
  const content = readFileSync(sourcePath, 'utf8');

  violations.push(
    ...collectMarkupStyleViolations(
      content,
      `Theme "${slug}": ${relativePath}`,
    ),
  );

  const cssImports = content.matchAll(/import\s+['"]([^'"]+\.css)['"]/g);
  for (const match of cssImports) {
    const imported = match[1];
    if (!imported.endsWith('tokens.css')) {
      violations.push(
        `Theme "${slug}": only tokens.css may be imported (${imported} in ${relativePath})`,
      );
    }
  }

  return violations;
}

/** Tailwind 以外のスタイル違反を検出する */
export function validateTailwindOnlyStyles(
  slug: string,
  themeDir: string,
): string[] {
  const cssViolations = listThemeCssFiles(themeDir).flatMap((cssPath) =>
    collectCssFileViolations(slug, themeDir, cssPath),
  );
  const sourceViolations = listThemeSourceFiles(themeDir).flatMap(
    (sourcePath) => collectSourceStyleViolations(slug, themeDir, sourcePath),
  );

  return [...cssViolations, ...sourceViolations];
}

/** layout.tsx の HTML 部品構造を検証する */
export function validateLayoutHtmlStructure(
  slug: string,
  layoutContent: string,
  options?: { allowSlugPlaceholder?: boolean },
): string[] {
  const violations: string[] = [];
  const stripped = stripJsxComments(layoutContent);

  if (!/<header[\s>]/.test(stripped)) {
    violations.push(
      `Theme "${slug}": layout.tsx must include a <header> element`,
    );
  }

  if (!/<main[\s>]/.test(stripped)) {
    violations.push(
      `Theme "${slug}": layout.tsx must include a <main> element`,
    );
  }

  const themeScopePattern = new RegExp(
    `theme[-_]${slug.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`,
  );
  const hasConcreteScope = themeScopePattern.test(stripped);
  const hasSlugPlaceholder =
    options?.allowSlugPlaceholder === true && /theme-\{\{slug}}/.test(stripped);
  if (!hasConcreteScope && !hasSlugPlaceholder) {
    violations.push(
      `Theme "${slug}": layout.tsx must apply theme scope class (theme-${slug})`,
    );
  }

  return violations;
}

/** 生 HTML ファイルの禁止 */
export function validateNoRawHtmlFiles(
  slug: string,
  themeDir: string,
): string[] {
  const violations: string[] = [];

  /** ディレクトリを再帰走査して生 HTML を検出する */
  function walk(dir: string): void {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const fullPath = join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(fullPath);
        continue;
      }

      if (entry.name.endsWith('.html') || entry.name.endsWith('.htm')) {
        violations.push(
          `Theme "${slug}": raw HTML files are not allowed (${relative(themeDir, fullPath)})`,
        );
      }
    }
  }

  walk(themeDir);
  return violations;
}

/** SiteUserMenu の header 内配置を検証する */
export function validateSiteUserMenuPlacement(
  slug: string,
  layoutContent: string,
): string[] {
  if (isSiteUserMenuInsideHeader(layoutContent)) {
    return [];
  }

  return [`Theme "${slug}": SiteUserMenu must be rendered inside <header>`];
}

/** フェーズ 6: ビルド時違反検知の後続 */
export function validateThemePhase6(slug: string, themeDir: string): string[] {
  const layoutPath = join(themeDir, 'layout.tsx');
  if (!existsSync(layoutPath)) {
    return [];
  }

  const layoutContent = readFileSync(layoutPath, 'utf8');

  return [
    ...validateNoRawHtmlFiles(slug, themeDir),
    ...validateTailwindOnlyStyles(slug, themeDir),
    ...validateLayoutHtmlStructure(slug, layoutContent),
    ...validateSiteUserMenuPlacement(slug, layoutContent),
  ];
}

/** 1 テーマ分を検証する */
export function validateTheme(slug: string, themeDir: string): string[] {
  const violations: string[] = [];

  if (RESERVED_SLUGS.has(slug)) {
    violations.push(`Theme slug "${slug}" is reserved`);
    return violations;
  }

  for (const file of REQUIRED_FILES) {
    if (!existsSync(join(themeDir, file))) {
      violations.push(`Theme "${slug}" is missing required file: ${file}`);
    }
  }

  if (violations.length > 0) {
    return violations;
  }

  const declaredSlug = readThemeSlugFromIndex(themeDir, slug);
  if (declaredSlug !== slug) {
    violations.push(
      `Theme "${slug}": index.ts theme.slug is "${declaredSlug}" but folder name is "${slug}"`,
    );
  }

  violations.push(...validateThemePhase6(slug, themeDir));
  violations.push(...validateImportedThemeRenderClasses(slug, themeDir));

  return violations;
}

/** themes/ 配下の全テーマを検証する */
export function validateAllThemes(themesDir: string): string[] {
  const entries = readdirSync(themesDir, { withFileTypes: true });
  const slugs = entries
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .filter((name) => !RESERVED_SLUGS.has(name))
    .sort();

  const violations: string[] = [];

  if (!slugs.includes('default')) {
    violations.push('Theme "default" is required as the fallback theme');
  }

  const duplicates = slugs.filter(
    (slug, index) => slugs.indexOf(slug) !== index,
  );
  for (const slug of duplicates) {
    violations.push(`Duplicate theme slug: "${slug}"`);
  }

  for (const slug of slugs) {
    violations.push(...validateTheme(slug, join(themesDir, slug)));
  }

  return violations;
}
