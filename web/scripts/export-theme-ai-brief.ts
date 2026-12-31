/**
 * AI 依頼用テーマブリーフを stdout またはファイルへ出力する CLI。
 */
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  buildThemeBriefJson,
  buildThemeBriefMarkdown,
} from './theme-import/brief';

/** CLI 引数 */
interface CliOptions {
  slug: string;
  format: 'markdown' | 'json';
  outputPath: string | null;
}

/**
 * CLI 引数をパースする
 *
 * @param argv プロセス引数（先頭2要素除く）
 */
function parseCliArgs(argv: string[]): CliOptions {
  let slug: string | null = null;
  let format: CliOptions['format'] = 'markdown';
  let outputPath: string | null = null;

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--slug') {
      slug = argv[index + 1] ?? null;
      index += 1;
      continue;
    }

    if (arg === '--format') {
      const value = argv[index + 1];
      if (value === 'markdown' || value === 'json') {
        format = value;
      }
      index += 1;
      continue;
    }

    if (arg === '--output') {
      outputPath = argv[index + 1] ?? null;
      index += 1;
    }
  }

  if (!slug) {
    throw new Error(
      'Usage: tsx scripts/export-theme-ai-brief.ts --slug <slug> [--format markdown|json] [--output path]',
    );
  }

  return { slug, format, outputPath };
}

/**
 * ブリーフ本文を生成する
 *
 * @param options CLI オプション
 */
function renderBrief(options: CliOptions): string {
  if (options.format === 'json') {
    return `${JSON.stringify(buildThemeBriefJson(options.slug), null, 2)}\n`;
  }

  return `${buildThemeBriefMarkdown(options.slug)}\n`;
}

/** エントリポイント */
function main(): void {
  const options = parseCliArgs(process.argv.slice(2));
  const content = renderBrief(options);

  if (options.outputPath) {
    const absolute = resolve(options.outputPath);
    writeFileSync(absolute, content, 'utf8');
    console.log(`Wrote theme brief to ${absolute}`);
    return;
  }

  process.stdout.write(content);
}

main();
