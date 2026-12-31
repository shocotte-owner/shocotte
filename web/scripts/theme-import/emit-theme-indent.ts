/**
 * emit 用 JSX インデント
 */

/**
 * JSX 本文をインデントする
 *
 * @param body JSX 本文
 * @param spaces 先頭スペース数
 */
export function indentJsxBody(body: string, spaces: number): string {
  const prefix = ' '.repeat(spaces);
  return body
    .split('\n')
    .map((line) => (line.length > 0 ? `${prefix}${line}` : line))
    .join('\n');
}
