/**
 * 取込 CLI の変換・emit
 */
import { THEME_TOKENS_APPEND_FILE_NAME } from '@/lib/themeTokensAppend';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { getThemePartByInputFileName, type ThemePartId } from './catalog';
import { themeImportWarningLine } from './cli-meta';
import { convertFormPageHtml } from './convert-form-page-html';
import { convertHomePageHtml } from './convert-home-page-html';
import {
  convertThemePartHtml,
  ThemePartConvertError,
} from './convert-part-html';
import { convertTopPageHtml } from './convert-top-page-html';
import { googleSansImportWarning } from './emit-theme-layout-font';
import {
  emitThemePackage,
  type ConvertedThemeParts,
} from './emit-theme-package';
import { tokensAppendViolationCode } from './emit-theme-package-helpers';
import { copyThemePreviewTopIfPresent } from './emit-theme-preview-top';
import { joinPartHtmlForCmsSource } from './extract-cms-html-source';
import { extractThemeTokenOverrides } from './extract-theme-tokens';
import { buildThemeImportTopSectionsLine } from './import-theme-top-sections-cli';
import { lintConvertedThemePartsProductUi } from './lint-converted-theme-parts-i18n';
import type { ThemePartLintResult } from './lint-part-html';
import { type ThemeImportManifest } from './manifest';
import { themeImportViolation } from './violation-codes';

/** CLI から渡す emit 入力 */
export interface ImportThemeEmitOptions {
  slug: string;
  inputDir: string;
  outputRoot: string;
  name: string | null;
  description: string | null;
  coversMember: boolean | null;
  coversEc: boolean | null;
}

/**
 * リンター結果を stderr へ出す（CLI と同じ）
 *
 * @param result リンター結果
 */
type ReportLintResult = (result: ThemePartLintResult) => boolean;

/**
 * 取込成功ログと TOP セクション行を stdout へ出す
 *
 * @param options CLI オプション
 * @param providedFiles 認識した部品数
 * @param written 書き込んだパス
 * @param reportLintResult リンター出力
 */
function logThemeImportSuccess(
  options: ImportThemeEmitOptions,
  providedFiles: string[],
  written: string[],
  reportLintResult: ReportLintResult,
): void {
  console.log(
    `Imported theme "${options.slug}" with ${providedFiles.length} part(s):`,
  );
  for (const filePath of written) {
    console.log(`  ${filePath}`);
  }

  try {
    console.log(buildThemeImportTopSectionsLine(options.inputDir));
  } catch (error) {
    reportLintResult({
      violations: [error instanceof Error ? error.message : String(error)],
      warnings: [],
    });
    process.exitCode = 1;
  }
}

/**
 * 入力ディレクトリの部品 HTML を変換する
 *
 * @param options slug と入力ディレクトリ
 */
export function convertProvidedThemeParts(options: {
  slug: string;
  inputDir: string;
  fileNames: string[];
}): ConvertedThemeParts {
  const convertedParts: ConvertedThemeParts = {};

  for (const fileName of options.fileNames) {
    const part = getThemePartByInputFileName(fileName);
    if (!part) {
      continue;
    }

    const html = readFileSync(join(options.inputDir, fileName), 'utf8');
    if (part.id === 'page.top') {
      convertedParts['page.top'] = convertTopPageHtml({
        slug: options.slug,
        html,
        skipLint: true,
      });
      continue;
    }

    if (part.id === 'page.form') {
      convertedParts['page.form'] = convertFormPageHtml({
        slug: options.slug,
        html,
        skipLint: true,
      });
      continue;
    }

    if (part.id === 'page.home') {
      convertedParts['page.home'] = convertHomePageHtml({
        slug: options.slug,
        html,
        skipLint: true,
      });
      continue;
    }

    convertedParts[
      part.id as Exclude<ThemePartId, 'page.top' | 'page.form' | 'page.home'>
    ] = convertThemePartHtml({
      slug: options.slug,
      partId: part.id,
      html,
      skipLint: true,
    });
  }

  return convertedParts;
}

/**
 * emit 用 meta を CLI と manifest から組み立てる
 *
 * @param options CLI オプション
 * @param manifest 取込 meta
 */
function resolveEmitThemeMeta(
  options: ImportThemeEmitOptions,
  manifest: ThemeImportManifest | undefined,
): NonNullable<Parameters<typeof emitThemePackage>[0]['meta']> {
  return {
    name: options.name ?? undefined,
    description: options.description ?? undefined,
    coversMember: options.coversMember ?? manifest?.coversMember,
    coversEc: options.coversEc ?? manifest?.coversEc,
  };
}

/**
 * 変換・emit まで進める
 *
 * @param options CLI オプション
 * @param providedFiles 認識した部品ファイル名
 * @param reportLintResult リンター出力
 * @param manifest
 */
export function emitConvertedThemeImport(
  options: ImportThemeEmitOptions,
  providedFiles: string[],
  reportLintResult: ReportLintResult,
  manifest?: ThemeImportManifest,
): void {
  let convertedParts: ConvertedThemeParts;
  try {
    convertedParts = convertProvidedThemeParts({
      slug: options.slug,
      inputDir: options.inputDir,
      fileNames: providedFiles,
    });
  } catch (error) {
    if (error instanceof ThemePartConvertError) {
      reportLintResult({
        violations: error.violations,
        warnings: [],
      });
      process.exitCode = 1;
      return;
    }

    throw error;
  }

  const emitViolations = lintConvertedThemePartsProductUi(convertedParts);
  if (emitViolations.length > 0) {
    reportLintResult({ violations: emitViolations, warnings: [] });
    process.exitCode = 1;
    return;
  }

  const tokenParts = providedFiles.flatMap((fileName) => {
    const part = getThemePartByInputFileName(fileName);
    if (!part) {
      return [];
    }

    return [
      {
        fileLabel: `File "${fileName}"`,
        html: readFileSync(join(options.inputDir, fileName), 'utf8'),
      },
    ];
  });
  const tokenOverrides = extractThemeTokenOverrides({
    slug: options.slug,
    parts: tokenParts,
  });
  const fontWarning = googleSansImportWarning(
    tokenOverrides['font-sans'] ?? '',
  );
  if (fontWarning !== null) {
    console.log(themeImportWarningLine(fontWarning));
  }

  const cmsHtmlSource = joinPartHtmlForCmsSource(
    providedFiles.map((fileName) =>
      readFileSync(join(options.inputDir, fileName), 'utf8'),
    ),
  );

  const tokensAppendPath = join(
    options.inputDir,
    THEME_TOKENS_APPEND_FILE_NAME,
  );
  const tokensAppendCss = existsSync(tokensAppendPath)
    ? readFileSync(tokensAppendPath, 'utf8')
    : '';
  const tokensAppendCode = tokensAppendViolationCode(tokensAppendCss);
  if (tokensAppendCode !== null) {
    reportLintResult({
      violations: [
        themeImportViolation(tokensAppendCode, {
          fileName: THEME_TOKENS_APPEND_FILE_NAME,
        }),
      ],
      warnings: [],
    });
    process.exitCode = 1;
    return;
  }

  const written = emitThemePackage({
    slug: options.slug,
    outputRoot: options.outputRoot,
    convertedParts,
    tokenOverrides,
    tokensAppendCss,
    cmsHtmlSource,
    meta: resolveEmitThemeMeta(options, manifest),
    themeI18nStrings: manifest?.strings,
  });

  const previewPath = copyThemePreviewTopIfPresent(
    options.inputDir,
    join(options.outputRoot, options.slug),
  );
  if (previewPath !== null) {
    written.push(previewPath);
  }

  logThemeImportSuccess(options, providedFiles, written, reportLintResult);
}
