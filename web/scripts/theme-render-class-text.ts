/**
 * 取込テーマの class 文字列を読む
 */

/** Tailwind class の続きになる文字。ここで切ると flex が flex-col に吸われる */
export const CLASS_TOKEN_CONTINUE = 'A-Za-z0-9_\\-:/\\[\\]#.()%';

export const CLASS_ATTR_PATTERN =
  /\b(?:[A-Za-z_][\w]*ClassName|className|class)\s*=/g;

/**
 * 正規表現用にリテラルをエスケープする
 *
 * @param value リテラル
 */
function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * 空白区切りの class トークンにする
 *
 * @param value class 属性の中身
 */
export function splitClassTokens(value: string): string[] {
  return value.split(/\s+/).filter((token) => token !== '');
}

/**
 * 引用符か
 *
 * @param char 文字
 */
function isQuote(char: string | undefined): char is '"' | "'" | '`' {
  return char === '"' || char === "'" || char === '`';
}

/**
 * 文字列リテラルを消費する
 *
 * @param content ソース
 * @param index 開始位置
 */
function consumeString(
  content: string,
  index: number,
): { text: string; next: number } | null {
  const quote = content[index];
  if (!isQuote(quote)) {
    return null;
  }

  let text = quote;
  let cursor = index + 1;
  while (cursor < content.length) {
    const char = content[cursor] ?? '';
    text += char;
    if (char === '\\') {
      const escaped = content[cursor + 1];
      if (escaped !== undefined) {
        text += escaped;
      }
      cursor += 2;
      continue;
    }
    if (char === quote) {
      return { text, next: cursor + 1 };
    }
    cursor += 1;
  }

  return { text, next: content.length };
}

/**
 * 行コメントの終わりの次の位置を返す
 *
 * @param content ソース
 * @param index スラッシュの位置
 */
function consumeLineComment(content: string, index: number): number | null {
  if (content[index] !== '/' || content[index + 1] !== '/') {
    return null;
  }

  let cursor = index;
  while (cursor < content.length && content[cursor] !== '\n') {
    cursor += 1;
  }

  return cursor < content.length ? cursor + 1 : cursor;
}

/**
 * ブロックコメントの終わりの次の位置を返す
 *
 * @param content ソース
 * @param index スラッシュの位置
 */
function consumeBlockComment(content: string, index: number): number | null {
  if (content[index] !== '/' || content[index + 1] !== '*') {
    return null;
  }

  let cursor = index + 2;
  while (cursor < content.length) {
    if (content[cursor] === '*' && content[cursor + 1] === '/') {
      return cursor + 2;
    }
    cursor += 1;
  }

  return content.length;
}

/**
 * 文字列の外にあるコメントだけを除く
 *
 * URL の // を行コメントと見なさない
 *
 * @param content ソース
 */
export function stripComments(content: string): string {
  let result = '';
  let index = 0;

  while (index < content.length) {
    const stringStep = consumeString(content, index);
    if (stringStep !== null) {
      result += stringStep.text;
      index = stringStep.next;
      continue;
    }
    const lineComment = consumeLineComment(content, index);
    if (lineComment !== null) {
      result += '\n';
      index = lineComment;
      continue;
    }
    const blockComment = consumeBlockComment(content, index);
    if (blockComment !== null) {
      index = blockComment;
      continue;
    }
    result += content[index] ?? '';
    index += 1;
  }

  return result;
}

/**
 * 引用符で囲まれた値を読む
 *
 * @param source ソース
 * @param start 開始引用符の位置
 * @param quote 引用符
 */
export function readQuoted(
  source: string,
  start: number,
  quote: string,
): { value: string; end: number } | null {
  const consumed = consumeString(source, start);
  if (
    consumed === null ||
    source[start] !== quote ||
    !consumed.text.endsWith(quote)
  ) {
    return null;
  }

  return {
    value: consumed.text.slice(1, -1),
    end: consumed.next,
  };
}

/**
 * 開始位置が引用符ならその終端の次を返す
 *
 * @param source ソース
 * @param index 位置
 */
function skipQuotedRegion(source: string, index: number): number {
  const consumed = consumeString(source, index);
  if (consumed === null) {
    return index;
  }

  return consumed.next;
}

/**
 * 波括弧式を文字列を意識して読む
 *
 * @param source ソース
 * @param start 開き波括弧の位置
 */
export function readBraced(
  source: string,
  start: number,
): { value: string; end: number } | null {
  let depth = 0;
  let index = start;

  while (index < source.length) {
    const skipped = skipQuotedRegion(source, index);
    if (skipped !== index) {
      index = skipped;
      continue;
    }
    if (source[index] === '{') {
      depth += 1;
      index += 1;
      continue;
    }
    if (source[index] === '}' && depth === 1) {
      return { value: source.slice(start + 1, index), end: index + 1 };
    }
    if (source[index] === '}') {
      depth -= 1;
    }
    index += 1;
  }

  return null;
}

/**
 * 両端が同じ引用符か
 *
 * @param value 文字列
 * @param quote 引用符
 */
function isWrapped(value: string, quote: string): boolean {
  return value.startsWith(quote) && value.endsWith(quote);
}

/**
 * 引用符だけの式を class トークンにする
 *
 * @param trimmed トリム済みの式
 */
function tokensFromQuotedExpression(trimmed: string): string[] | null {
  if (!isWrapped(trimmed, '"') && !isWrapped(trimmed, "'")) {
    return null;
  }

  const read = readQuoted(trimmed, 0, trimmed[0] ?? '"');
  if (read === null || read.end !== trimmed.length) {
    return null;
  }

  return splitClassTokens(read.value);
}

/**
 * 静的な class 式だけをトークンにする
 *
 * @param expression 属性値
 */
export function tokensFromExpression(expression: string): string[] | null {
  const trimmed = expression.trim();
  const quoted = tokensFromQuotedExpression(trimmed);
  if (quoted !== null) {
    return quoted;
  }
  if (isWrapped(trimmed, '`') && !trimmed.includes('${')) {
    return splitClassTokens(trimmed.slice(1, -1));
  }

  return null;
}

/**
 * ソース上で class トークンが独立しているか
 *
 * @param source 検索対象
 * @param token class トークン
 */
export function sourceContainsClassToken(
  source: string,
  token: string,
): boolean {
  const pattern = new RegExp(
    `(?<![${CLASS_TOKEN_CONTINUE}])${escapeRegExp(token)}(?![${CLASS_TOKEN_CONTINUE}])`,
  );

  return pattern.test(source);
}
