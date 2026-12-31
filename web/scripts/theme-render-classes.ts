/**
 * 取込テーマの描画 class と cms-html-source.ts の一致
 *
 * 内蔵の default / journal は手書きであり、この契約の対象外。
 * リポジトリ内のデモテーマも、公開後に取り込むテーマも、同じ取込契約にする。
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  builtCssContainsClass,
  isTailwindVariantMarkerClass,
} from './theme-built-css-class';
import {
  CMS_HTML_SOURCE_FILE_NAME,
  CMS_LIVE_TOP_SOURCE_FILE_NAME,
} from './theme-import/extract-cms-html-source';
import { isBuiltinThemeSlug } from './theme-registry/builtin-slugs';
import {
  extractCmsHtmlSourceClassTokens,
  scanRenderedThemeClasses,
} from './theme-render-class-scan';
import { sourceContainsClassToken } from './theme-render-class-text';

export {
  builtCssContainsClass,
  escapeTailwindClassForCss,
  isTailwindVariantMarkerClass,
} from './theme-built-css-class';
export { scanRenderedThemeClasses } from './theme-render-class-scan';

/**
 * 追えない className の違反文にする
 *
 * @param slug テーマ slug
 * @param paths ファイル相対パス
 */
function untraceableViolations(
  slug: string,
  paths: readonly string[],
): string[] {
  return paths.map(
    (relativePath) =>
      `Theme "${slug}": className cannot be resolved statically (${relativePath})`,
  );
}

/**
 * 不足 class の違反文にする
 *
 * @param slug テーマ slug
 * @param source cms-html-source 本文
 * @param tokens 描画側の静的 class
 */
function missingClassViolations(
  slug: string,
  source: string,
  tokens: readonly string[],
): string[] {
  return tokens
    .filter((token) => !sourceContainsClassToken(source, token))
    .map(
      (token) =>
        `Theme "${slug}": static class "${token}" is missing from cms-html-source.ts`,
    );
}

/**
 * 取込テーマの描画 class が cms-html-source.ts に含まれるか検証する
 *
 * 内蔵テーマは手書きのため検査しない
 *
 * @param slug テーマ slug
 * @param themeDir テーマディレクトリ
 */
export function validateImportedThemeRenderClasses(
  slug: string,
  themeDir: string,
): string[] {
  if (isBuiltinThemeSlug(slug)) {
    return [];
  }

  const sourcePath = join(themeDir, CMS_HTML_SOURCE_FILE_NAME);
  if (!existsSync(sourcePath)) {
    return [
      `Theme "${slug}": cms-html-source.ts is required for an imported theme`,
    ];
  }

  const source = readFileSync(sourcePath, 'utf8');
  const scan = scanRenderedThemeClasses(themeDir);

  return [
    ...untraceableViolations(slug, scan.untraceable),
    ...missingClassViolations(slug, source, scan.tokens),
  ];
}

/**
 * 足りない class を既存モジュールのテンプレート末尾へ足す
 *
 * 部品 HTML の本文は作り直さない
 *
 * @param source モジュール本文
 * @param tokens 描画側の静的 class
 */
export function insertMissingClassesIntoModule(
  source: string,
  tokens: readonly string[],
): string | null {
  if (!source.includes('export const cmsHtmlSource = `')) {
    return null;
  }
  const closing = source.lastIndexOf('`;');
  if (closing === -1) {
    return null;
  }

  const missing = tokens.filter(
    (token) => !sourceContainsClassToken(source, token),
  );
  if (missing.length === 0) {
    return source;
  }

  const quote = missing.some((token) => token.includes('"')) ? "'" : '"';
  const sink = `<div class=${quote}${missing.join(' ')}${quote} data-shocotte-emitted-classes></div>\n`;
  const prefix = source[closing - 1] === '\n' ? '' : '\n';

  return `${source.slice(0, closing)}${prefix}${sink}${source.slice(closing)}`;
}

/**
 * 描画 TSX の静的 class を cms-html-source.ts へ同じ生成で含める
 *
 * @param themeDir テーマディレクトリ
 */
export function syncCmsHtmlSourceWithRenderedClasses(themeDir: string): void {
  const sourcePath = join(themeDir, CMS_HTML_SOURCE_FILE_NAME);
  const source = readFileSync(sourcePath, 'utf8');
  const scan = scanRenderedThemeClasses(themeDir);
  if (scan.untraceable.length > 0) {
    throw new Error(
      `Static className could not be resolved: ${scan.untraceable.join(', ')}`,
    );
  }

  const next = insertMissingClassesIntoModule(source, scan.tokens);
  if (next === null) {
    throw new Error(`${sourcePath} is not a cmsHtmlSource template`);
  }
  if (next !== source) {
    writeFileSync(sourcePath, next, 'utf8');
  }
}

/**
 * スキャン用ソースにある class のうち、生成 CSS に無いものを返す
 *
 * @param source モジュール本文
 * @param css 連結した生成 CSS
 */
export function classesMissingFromBuiltCss(
  source: string,
  css: string,
): string[] {
  return extractCmsHtmlSourceClassTokens(source).filter(
    (token) =>
      !isTailwindVariantMarkerClass(token) &&
      !builtCssContainsClass(css, token),
  );
}

/**
 * 1 テーマの生成 CSS 違反を集める
 *
 * 管理 HTML の class は cms-live-top-source.ts があるときだけ見る
 *
 * @param themesDir themes ディレクトリ
 * @param slug テーマ slug
 * @param css 連結した生成 CSS
 */
function builtCssViolationsForTheme(
  themesDir: string,
  slug: string,
  css: string,
): string[] {
  const sourcePath = join(themesDir, slug, CMS_HTML_SOURCE_FILE_NAME);
  if (!existsSync(sourcePath)) {
    return [
      `Theme "${slug}": cms-html-source.ts is required for an imported theme`,
    ];
  }

  const missing = new Set(
    classesMissingFromBuiltCss(readFileSync(sourcePath, 'utf8'), css),
  );
  const livePath = join(themesDir, slug, CMS_LIVE_TOP_SOURCE_FILE_NAME);
  if (existsSync(livePath)) {
    for (const token of classesMissingFromBuiltCss(
      readFileSync(livePath, 'utf8'),
      css,
    )) {
      missing.add(token);
    }
  }

  return [...missing]
    .sort()
    .map(
      (token) => `Theme "${slug}": class "${token}" is missing from built CSS`,
    );
}

/**
 * 取込テーマの契約 class と、ある場合は管理 HTML の class が生成 CSS に無ければ違反にする
 *
 * @param themesDir themes ディレクトリ
 * @param css 連結した生成 CSS
 */
export function collectBuiltCssClassViolations(
  themesDir: string,
  css: string,
): string[] {
  return readdirSync(themesDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .filter((name) => name !== '_shared' && !isBuiltinThemeSlug(name))
    .sort()
    .flatMap((slug) => builtCssViolationsForTheme(themesDir, slug, css));
}
