/**
 * テーマディレクトリの描画 class を集める
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import {
  CMS_HTML_SOURCE_FILE_NAME,
  CMS_LIVE_TOP_SOURCE_FILE_NAME,
} from './theme-import/extract-cms-html-source';
import {
  CLASS_ATTR_PATTERN,
  readBraced,
  readQuoted,
  splitClassTokens,
  stripComments,
  tokensFromExpression,
} from './theme-render-class-text';

const SOURCE_EXTENSIONS = new Set(['ts', 'tsx']);

/** 描画ソースから集めた class */
export interface RenderedClassScan {
  tokens: string[];
  untraceable: string[];
}

/**
 * 空白を飛ばす
 *
 * @param content ソース
 * @param index 開始位置
 */
function skipSpace(content: string, index: number): number {
  let cursor = index;
  while (
    content[cursor] === ' ' ||
    content[cursor] === '\n' ||
    content[cursor] === '\t'
  ) {
    cursor += 1;
  }

  return cursor;
}

/**
 * 波括弧の class 式を記録する
 *
 * @param content ソース
 * @param index 開き波括弧
 * @param tokens 収集先
 */
function recordBracedClass(
  content: string,
  index: number,
  tokens: Set<string>,
): { next: number; untraceable: boolean } {
  const read = readBraced(content, index);
  if (read === null) {
    return { next: index, untraceable: true };
  }

  const resolved = tokensFromExpression(read.value);
  if (resolved === null) {
    return { next: read.end, untraceable: true };
  }
  for (const token of resolved) {
    tokens.add(token);
  }

  return { next: read.end, untraceable: false };
}

/**
 * 属性値の class を記録する
 *
 * @param content ソース
 * @param index 値の開始
 * @param tokens 収集先
 */
function recordClassValue(
  content: string,
  index: number,
  tokens: Set<string>,
): { next: number; untraceable: boolean } {
  const char = content[index];
  if (char === '"' || char === "'") {
    const read = readQuoted(content, index, char);
    if (read === null) {
      return { next: index, untraceable: true };
    }
    for (const token of splitClassTokens(read.value)) {
      tokens.add(token);
    }

    return { next: read.end, untraceable: false };
  }
  if (char === '{') {
    return recordBracedClass(content, index, tokens);
  }

  return { next: index, untraceable: true };
}

/**
 * 1 ファイルの静的 class を集める
 *
 * @param content コメント除去済みソース
 */
function scanSourceText(content: string): {
  tokens: string[];
  untraceable: boolean;
} {
  const tokens = new Set<string>();
  const pattern = new RegExp(CLASS_ATTR_PATTERN.source, 'g');
  let untraceable = false;
  let match: RegExpExecArray | null = pattern.exec(content);

  while (match !== null) {
    const index = skipSpace(content, match.index + match[0].length);
    const recorded = recordClassValue(content, index, tokens);
    if (recorded.untraceable) {
      untraceable = true;
    }
    if (recorded.next === index) {
      break;
    }
    pattern.lastIndex = recorded.next;
    match = pattern.exec(content);
  }

  return { tokens: [...tokens], untraceable };
}

/**
 * テーマソース 1 ファイルを収集へ足す
 *
 * @param themeDir テーマディレクトリ
 * @param fullPath ファイルパス
 * @param tokens 収集先
 * @param untraceable 追えないファイル
 */
function collectSourceFile(
  themeDir: string,
  fullPath: string,
  tokens: Set<string>,
  untraceable: string[],
): void {
  const fileName = fullPath.split('/').pop() ?? '';
  const extension = fileName.split('.').pop() ?? '';
  if (
    !SOURCE_EXTENSIONS.has(extension) ||
    fileName === CMS_HTML_SOURCE_FILE_NAME ||
    fileName === CMS_LIVE_TOP_SOURCE_FILE_NAME
  ) {
    return;
  }

  const scanned = scanSourceText(stripComments(readFileSync(fullPath, 'utf8')));
  for (const token of scanned.tokens) {
    tokens.add(token);
  }
  if (scanned.untraceable) {
    untraceable.push(relative(themeDir, fullPath));
  }
}

/**
 * ディレクトリを再帰走査する
 *
 * @param themeDir テーマディレクトリ
 * @param dir 現在のディレクトリ
 * @param tokens 収集先
 * @param untraceable 追えないファイル
 */
function walkThemeSources(
  themeDir: string,
  dir: string,
  tokens: Set<string>,
  untraceable: string[],
): void {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      walkThemeSources(themeDir, fullPath, tokens, untraceable);
      continue;
    }
    collectSourceFile(themeDir, fullPath, tokens, untraceable);
  }
}

/**
 * 描画 TS/TSX の静的 class と、追えない className を集める
 *
 * cms-html-source.ts と cms-live-top-source.ts は描画ではないので読まない
 *
 * @param themeDir テーマディレクトリ
 */
export function scanRenderedThemeClasses(themeDir: string): RenderedClassScan {
  const tokens = new Set<string>();
  const untraceable: string[] = [];
  walkThemeSources(themeDir, themeDir, tokens, untraceable);

  return {
    tokens: [...tokens].sort(),
    untraceable,
  };
}

/**
 * cms-html-source.ts の class 属性からトークンを集める
 *
 * @param source モジュール本文
 */
export function extractCmsHtmlSourceClassTokens(source: string): string[] {
  const tokens = new Set<string>();
  const pattern = /\bclass\s*=\s*(["'])/g;
  let match: RegExpExecArray | null = pattern.exec(source);

  while (match !== null) {
    const quote = match[1] ?? '"';
    const read = readQuoted(source, match.index + match[0].length - 1, quote);
    if (read === null) {
      break;
    }
    for (const token of splitClassTokens(read.value)) {
      tokens.add(token);
    }
    pattern.lastIndex = read.end;
    match = pattern.exec(source);
  }

  return [...tokens].sort();
}
