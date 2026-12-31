/**
 * 変換済み部品 JSX からテーマパッケージを emit する。
 */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { syncCmsHtmlSourceWithRenderedClasses } from '../theme-render-classes';
import { assertValidThemeImportSlug } from './brief';
import { THEME_PART_CATALOG, type ShocotteTokenId } from './catalog';
import { buildEmittedTokensCss } from './emit-theme-package-helpers';
import { writeConvertedPageParts } from './emit-theme-package-write-pages';
import {
  buildIndexSource,
  buildLayoutSource,
  metaExportNameFromSlug,
  type ConvertedThemeParts,
} from './emit-theme-page-sources';
import {
  CMS_HTML_SOURCE_FILE_NAME,
  buildCmsHtmlSourceModule,
} from './extract-cms-html-source';
import { formatEmittedThemePackage } from './format-emitted-theme-package';
import type { ThemeImportStrings } from './manifest';
import { buildThemeI18nJsonContent } from './theme-import-manifest-i18n';

export { buildTokensCss } from './emit-theme-package-helpers';
export { metaExportNameFromSlug, type ConvertedThemeParts };

/** emit オプション */
export interface EmitThemePackageOptions {
  slug: string;
  outputRoot: string;
  convertedParts: ConvertedThemeParts;
  meta?: {
    name?: string;
    description?: string;
    coversMember?: boolean;
    coversEc?: boolean;
    version?: string;
  };
  /** manifest strings → theme.i18n.json */
  themeI18nStrings?: ThemeImportStrings;
  tokenOverrides?: Partial<Record<ShocotteTokenId, string>>;
  /** tokens.append.css。`.theme-default` を slug へ置換して末尾へ足す */
  tokensAppendCss?: string;
  cmsHtmlSource?: string;
}

/**
 * slug から表示名を導出する
 *
 * @param slug テーマ slug
 */
function defaultMetaNameFromSlug(slug: string): string {
  return slug
    .split(/[-_]+/)
    .filter(Boolean)
    .map((segment) => segment.charAt(0).toUpperCase() + segment.slice(1))
    .join(' ');
}

/**
 * theme.meta.ts ソースを生成する
 *
 * @param slug テーマ slug
 * @param meta メタ情報
 */
function buildThemeMetaSource(
  slug: string,
  meta: NonNullable<EmitThemePackageOptions['meta']>,
): string {
  const exportName = metaExportNameFromSlug(slug);
  const name = meta.name ?? defaultMetaNameFromSlug(slug);
  const description = meta.description?.trim() ?? '';
  const coversMember = meta.coversMember === true;
  const coversEc = meta.coversEc === true;
  const version = meta.version ?? '1.0.0';

  return `/** ${slug} テーマのメタ情報 */
export const ${exportName} = {
  name: ${JSON.stringify(name)},
  description: ${JSON.stringify(description)},
  coversMember: ${coversMember ? 'true' : 'false'},
  coversEc: ${coversEc ? 'true' : 'false'},
  version: ${JSON.stringify(version)},
};
`;
}

/**
 * ファイルを書き込む（親ディレクトリを作成）
 *
 * @param filePath 出力パス
 * @param content ファイル内容
 */
function writeThemeFile(filePath: string, content: string): void {
  mkdirSync(dirname(filePath), { recursive: true });
  writeFileSync(filePath, content, 'utf8');
}

/**
 * テーマパッケージをディスクへ emit する
 *
 * @param options emit オプション
 */
export function emitThemePackage(options: EmitThemePackageOptions): string[] {
  assertValidThemeImportSlug(options.slug);

  const themeDir = join(options.outputRoot, options.slug);
  const written: string[] = [];

  writeThemeFile(
    join(themeDir, 'theme.meta.ts'),
    buildThemeMetaSource(options.slug, options.meta ?? {}),
  );
  written.push(join(themeDir, 'theme.meta.ts'));

  writeThemeFile(
    join(themeDir, 'tokens.css'),
    buildEmittedTokensCss(
      options.slug,
      options.tokenOverrides,
      options.tokensAppendCss,
    ),
  );
  written.push(join(themeDir, 'tokens.css'));

  const cmsHtmlSourcePath = join(themeDir, CMS_HTML_SOURCE_FILE_NAME);
  writeThemeFile(
    cmsHtmlSourcePath,
    buildCmsHtmlSourceModule(options.cmsHtmlSource ?? ''),
  );
  written.push(cmsHtmlSourcePath);

  if (
    options.themeI18nStrings !== undefined &&
    Object.keys(options.themeI18nStrings).length > 0
  ) {
    const themeI18nPath = join(themeDir, 'theme.i18n.json');
    writeThemeFile(
      themeI18nPath,
      buildThemeI18nJsonContent(options.themeI18nStrings),
    );
    written.push(themeI18nPath);
  }

  if (options.convertedParts['layout.shell']) {
    const layoutPath = join(themeDir, 'layout.tsx');
    writeThemeFile(
      layoutPath,
      buildLayoutSource(
        options.slug,
        options.convertedParts['layout.shell'],
        options.tokenOverrides?.['font-sans'] ?? '',
      ),
    );
    written.push(layoutPath);
  }

  written.push(
    ...writeConvertedPageParts({
      slug: options.slug,
      themeDir,
      convertedParts: options.convertedParts,
      writeThemeFile,
    }),
  );

  const indexPath = join(themeDir, 'index.ts');
  writeThemeFile(
    indexPath,
    buildIndexSource(options.slug, options.convertedParts),
  );
  written.push(indexPath);

  if (!options.convertedParts['layout.shell']) {
    throw new Error(
      `Theme "${options.slug}" requires layout.shell part to emit a valid ThemePackage`,
    );
  }

  // prettier 設定・プラグインは web パッケージ基準（outputRoot が一時ディレクトリでも可）
  const webRoot = resolve(import.meta.dirname, '../..');
  formatEmittedThemePackage(themeDir, webRoot);
  syncCmsHtmlSourceWithRenderedClasses(themeDir);
  formatEmittedThemePackage(themeDir, webRoot);

  return written;
}

/**
 * 入力ディレクトリに存在する部品 HTML ファイル名一覧
 *
 * @param inputDir 入力ディレクトリ
 */
export function listProvidedPartInputFiles(inputDir: string): string[] {
  if (!existsSync(inputDir)) {
    throw new Error(`Input directory does not exist: ${inputDir}`);
  }

  return THEME_PART_CATALOG.map((part) => part.inputFileName).filter(
    (fileName) => existsSync(join(inputDir, fileName)),
  );
}
