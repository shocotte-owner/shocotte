/**
 * 部品 HTML ディレクトリを変換前に検証する CLI。
 */
import { resolve } from 'node:path';
import { lintThemePartDirectory } from './theme-import/lint-part-html';

/** CLI 引数 */
interface CliOptions {
  slug: string;
  inputDir: string;
}

/**
 * CLI 引数をパースする
 *
 * @param argv プロセス引数（先頭2要素除く）
 */
function parseCliArgs(argv: string[]): CliOptions {
  let slug: string | null = null;
  let inputDir: string | null = null;

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--slug') {
      slug = argv[index + 1] ?? null;
      index += 1;
      continue;
    }

    if (arg === '--input') {
      inputDir = argv[index + 1] ?? null;
      index += 1;
    }
  }

  if (!slug || !inputDir) {
    throw new Error(
      'Usage: tsx scripts/lint-theme-part-html.ts --slug <slug> --input <parts-dir>',
    );
  }

  return { slug, inputDir: resolve(inputDir) };
}

/** エントリポイント */
function main(): void {
  const options = parseCliArgs(process.argv.slice(2));
  const result = lintThemePartDirectory(options);

  for (const warning of result.warnings) {
    console.warn(`warning: ${warning}`);
  }

  if (result.violations.length > 0) {
    for (const violation of result.violations) {
      console.error(`error: ${violation}`);
    }
    process.exitCode = 1;
    return;
  }

  console.log(`Validated theme part HTML for slug "${options.slug}"`);
}

main();
