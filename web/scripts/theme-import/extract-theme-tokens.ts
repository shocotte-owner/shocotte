/**
 * 部品 HTML から data-shocotte-token を決定的に抽出する。
 */
import { type DefaultTreeAdapterTypes, parse } from 'parse5';
import {
  type ShocotteTokenId,
  isKnownShocotteTokenId,
  THEME_SHOCOTTE_TOKEN_DEFAULTS,
} from './catalog';
import { themeImportViolation } from './violation-codes';

/** parse5 要素ノード */
type Element = DefaultTreeAdapterTypes.Element;
/** parse5 ツリーノード */
type Node = DefaultTreeAdapterTypes.Node;

const HEX_COLOR_PATTERN = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;
const ROOT_BG_HEURISTIC_PATTERN = /bg-\[(#[0-9a-fA-F]{3,8})]/;

/** 明示トークン 1 件 */
export interface ExplicitShocotteToken {
  tokenId: string;
  value: string;
}

/**
 * 要素ツリーを走査する
 *
 * @param node 現在ノード
 * @param visit 要素訪問コールバック
 */
function visitElements(node: Node, visit: (element: Element) => void): void {
  if (node.nodeName === '#text' || node.nodeName === '#comment') {
    return;
  }

  const element = node as Element;
  if (element.tagName) {
    visit(element);
  }

  for (const child of element.childNodes) {
    visitElements(child, visit);
  }
}

/**
 * 要素の class 属性値を返す
 *
 * @param element HTML 要素
 */
function readClassName(element: Element): string {
  return element.attrs.find((attr) => attr.name === 'class')?.value ?? '';
}

/**
 * 要素の data-shocotte-token 属性値を返す
 *
 * @param element HTML 要素
 */
function readTokenId(element: Element): string | undefined {
  return element.attrs.find((attr) => attr.name === 'data-shocotte-token')
    ?.value;
}

/**
 * 要素の data-shocotte-value 属性値を返す
 *
 * @param element HTML 要素
 */
function readTokenValue(element: Element): string | undefined {
  return element.attrs.find((attr) => attr.name === 'data-shocotte-value')
    ?.value;
}

/**
 * トークン値が有効か
 *
 * @param tokenId トークン ID
 * @param value 属性値
 */
export function isValidShocotteTokenValue(
  tokenId: ShocotteTokenId,
  value: string,
): boolean {
  const trimmed = value.trim();
  if (trimmed === '') {
    return false;
  }

  if (tokenId === 'font-sans') {
    return trimmed.length > 0;
  }

  return HEX_COLOR_PATTERN.test(trimmed);
}

/**
 * HTML から明示トークンを列挙する
 *
 * @param html 部品 HTML
 */
export function listExplicitShocotteTokensFromHtml(
  html: string,
): ExplicitShocotteToken[] {
  const document = parse(html);
  const tokens: ExplicitShocotteToken[] = [];

  visitElements(document, (element) => {
    const tokenId = readTokenId(element);
    if (!tokenId) {
      return;
    }

    const value = readTokenValue(element) ?? '';
    tokens.push({ tokenId, value });
  });

  return tokens;
}

/**
 * 1 部品 HTML のトークン違反を検証する
 *
 * @param html 部品 HTML
 * @param fileName エラーメッセージ用ラベル
 */
export function lintShocotteTokensInHtml(
  html: string,
  fileName: string,
): string[] {
  const violations: string[] = [];
  const seenInFile = new Map<string, number>();

  for (const token of listExplicitShocotteTokensFromHtml(html)) {
    if (!isKnownShocotteTokenId(token.tokenId)) {
      violations.push(
        themeImportViolation('token.unknown', {
          fileName,
          tokenId: token.tokenId,
        }),
      );
      continue;
    }

    if (!readTokenValueFromPair(token)) {
      violations.push(
        themeImportViolation('token.missing_value', {
          fileName,
          tokenId: token.tokenId,
        }),
      );
      continue;
    }

    if (!isValidShocotteTokenValue(token.tokenId, token.value)) {
      violations.push(
        themeImportViolation('token.invalid_value', {
          fileName,
          tokenId: token.tokenId,
        }),
      );
    }

    const count = (seenInFile.get(token.tokenId) ?? 0) + 1;
    seenInFile.set(token.tokenId, count);
    if (count > 1) {
      violations.push(
        themeImportViolation('token.duplicate_in_file', {
          fileName,
          tokenId: token.tokenId,
        }),
      );
    }
  }

  return violations;
}

/**
 * 明示トークン行から value が空でないか
 *
 * @param token 明示トークン
 */
function readTokenValueFromPair(token: ExplicitShocotteToken): boolean {
  return token.value.trim().length > 0;
}

/**
 * 複数部品 HTML 間のトークン重複を検証する
 *
 * @param files ファイルラベルと HTML
 */
export function lintShocotteTokensAcrossFiles(
  files: Array<{ fileName: string; html: string }>,
): string[] {
  const violations: string[] = [];
  const firstSeen = new Map<string, string>();

  for (const file of files) {
    for (const token of listExplicitShocotteTokensFromHtml(file.html)) {
      if (!isKnownShocotteTokenId(token.tokenId)) {
        continue;
      }

      const prior = firstSeen.get(token.tokenId);
      if (prior && prior !== file.fileName) {
        violations.push(
          themeImportViolation('token.duplicate_across_files', {
            fileName: file.fileName,
            tokenId: token.tokenId,
            otherFileName: prior,
          }),
        );
        continue;
      }

      if (!prior) {
        firstSeen.set(token.tokenId, file.fileName);
      }
    }
  }

  return violations;
}

/**
 * ルート .theme-{slug} の bg-[#hex] から background を推定する
 *
 * @param html 部品 HTML
 * @param slug テーマ slug
 */
export function extractHeuristicBackgroundFromHtml(
  html: string,
  slug: string,
): string | undefined {
  const document = parse(html);
  let background: string | undefined;

  visitElements(document, (element) => {
    if (background) {
      return;
    }

    const className = readClassName(element);
    if (!className.includes(`theme-${slug}`)) {
      return;
    }

    const match = className.match(ROOT_BG_HEURISTIC_PATTERN);
    if (match?.[1]) {
      background = match[1];
    }
  });

  return background;
}

/**
 * 全部品 HTML からトークン上書きマップを構築する（未指定は default）
 *
 * @param options slug と部品 HTML 一覧
 */
export function extractThemeTokenOverrides(options: {
  slug: string;
  parts: Array<{ fileLabel: string; html: string }>;
}): Partial<Record<ShocotteTokenId, string>> {
  const overrides: Partial<Record<ShocotteTokenId, string>> = {};

  for (const part of options.parts) {
    for (const token of listExplicitShocotteTokensFromHtml(part.html)) {
      if (!isKnownShocotteTokenId(token.tokenId)) {
        continue;
      }

      overrides[token.tokenId] = token.value.trim();
    }

    const heuristicBackground = extractHeuristicBackgroundFromHtml(
      part.html,
      options.slug,
    );
    if (heuristicBackground && overrides.background === undefined) {
      overrides.background = heuristicBackground;
    }
  }

  return overrides;
}

/**
 * トークン上書きを既定値とマージした完全マップを返す
 *
 * @param overrides 明示・ヒューリスティック由来の上書き
 */
export function resolveThemeTokenValues(
  overrides: Partial<Record<ShocotteTokenId, string>> = {},
): Record<ShocotteTokenId, string> {
  return {
    ...THEME_SHOCOTTE_TOKEN_DEFAULTS,
    ...overrides,
  };
}
