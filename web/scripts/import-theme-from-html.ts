/**
 * 部品 HTML ディレクトリからテーマパッケージを生成する CLI。
 */
import { resolve } from 'node:path';
import { assertValidThemeImportSlug } from './theme-import/brief';
import { THEME_IMPORT_WARNING_PREFIX } from './theme-import/cli-meta';
import { listProvidedPartInputFiles } from './theme-import/emit-theme-package';
import { emitConvertedThemeImport } from './theme-import/import-theme-emit';
import {
  lintThemePartDirectory,
  type ThemePartLintResult,
} from './theme-import/lint-part-html';
import { readThemeImportManifestFromDir } from './theme-import/manifest';
import { assertThemeImportMediaFilesExist } from './theme-import/theme-import-media';
import { themeImportViolation } from './theme-import/violation-codes';

/** CLI 引数 */
interface CliOptions {
  slug: string;
  inputDir: string;
  outputRoot: string;
  name: string | null;
  description: string | null;
  coversMember: boolean | null;
  coversEc: boolean | null;
}

/** CLI パース中の可変状態 */
interface CliParseState {
  slug: string | null;
  inputDir: string | null;
  outputRoot: string;
  name: string | null;
  description: string | null;
}

/**
 * 単一 CLI フラグを状態へ反映する
 *
 * @param arg 現在の引数
 * @param argv 全引数
 * @param index 現在インデックス
 * @param state パース状態
 */
function applyCliFlag(
  arg: string,
  argv: string[],
  index: number,
  state: CliParseState,
): number {
  const value = argv[index + 1] ?? null;

  if (arg === '--slug') {
    state.slug = value;
    return index + 1;
  }

  if (arg === '--input') {
    state.inputDir = value;
    return index + 1;
  }

  if (arg === '--output') {
    state.outputRoot = resolve(value ?? '');
    return index + 1;
  }

  if (arg === '--name') {
    state.name = value;
    return index + 1;
  }

  if (arg === '--description') {
    state.description = value;
    return index + 1;
  }

  return index;
}

/**
 * CLI 引数をパースする
 *
 * @param argv プロセス引数（先頭2要素除く）
 */
function parseCliArgs(argv: string[]): CliOptions {
  const state: CliParseState = {
    slug: null,
    inputDir: null,
    outputRoot: resolve(import.meta.dirname, '../src/themes'),
    name: null,
    description: null,
  };

  for (let index = 0; index < argv.length; index += 1) {
    index = applyCliFlag(argv[index] ?? '', argv, index, state);
  }

  if (!state.inputDir) {
    throw new Error(
      'Usage: tsx scripts/import-theme-from-html.ts --input <parts-dir> [--slug <slug>] [--output web/src/themes] [--name ...] [--description ...]',
    );
  }

  const inputDir = resolve(state.inputDir);
  let slug = state.slug;
  let name = state.name;
  let description = state.description;

  if (!slug) {
    const manifest = readThemeImportManifestFromDir(inputDir);
    slug = manifest.slug;
    name = name ?? manifest.name;
    description = description ?? manifest.description ?? null;
  }

  if (!slug) {
    throw new Error(
      'Usage: tsx scripts/import-theme-from-html.ts --input <parts-dir> [--slug <slug>] ... or include theme.import.meta.json in the input directory',
    );
  }

  return {
    slug,
    inputDir,
    outputRoot: state.outputRoot,
    name,
    description,
    coversMember: null,
    coversEc: null,
  };
}

/**
 * リンター結果を stderr へ出力する
 *
 * @param result リンター結果
 */
function reportLintResult(result: ThemePartLintResult): boolean {
  for (const warning of result.warnings) {
    if (warning.startsWith(THEME_IMPORT_WARNING_PREFIX)) {
      console.log(warning);
      continue;
    }

    console.warn(`warning: ${warning}`);
  }

  if (result.violations.length === 0) {
    return true;
  }

  for (const violation of result.violations) {
    console.error(`error: ${violation}`);
  }

  return false;
}

/** エントリポイント */
function main(): void {
  const options = parseCliArgs(process.argv.slice(2));
  assertValidThemeImportSlug(options.slug);

  const lint = lintThemePartDirectory({
    slug: options.slug,
    inputDir: options.inputDir,
  });

  if (!reportLintResult(lint)) {
    process.exitCode = 1;
    return;
  }

  const providedFiles = listProvidedPartInputFiles(options.inputDir);
  if (providedFiles.length === 0) {
    console.error(
      `error: ${themeImportViolation('import.no_recognized_parts')}`,
    );
    process.exitCode = 1;
    return;
  }

  const mediaPaths =
    readThemeImportManifestFromDir(options.inputDir).media ?? [];
  const manifest = readThemeImportManifestFromDir(options.inputDir);
  try {
    assertThemeImportMediaFilesExist(options.inputDir, mediaPaths);
  } catch (error) {
    console.error(
      `error: ${error instanceof Error ? error.message : String(error)}`,
    );
    process.exitCode = 1;
    return;
  }

  emitConvertedThemeImport(options, providedFiles, reportLintResult, manifest);
}

main();
