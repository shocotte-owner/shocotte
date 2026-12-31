/**
 * テーマ emit 用のトークン CSS 生成ヘルパ
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { SHOCOTTE_TOKEN_CSS_VARS, type ShocotteTokenId } from './catalog';

const DEFAULT_TOKENS_TEMPLATE = readFileSync(
  resolve(import.meta.dirname, '../../src/themes/default/tokens.css'),
  'utf8',
);

/**
 * CSS カスタムプロパティの値を置換する
 *
 * @param css CSS 文字列
 * @param cssVar カスタムプロパティ名
 * @param value 新しい値
 */
function replaceCssCustomProperty(
  css: string,
  cssVar: string,
  value: string,
): string {
  const needle = `${cssVar}:`;
  const start = css.indexOf(needle);
  if (start === -1) {
    return css;
  }

  const valueStart = start + needle.length;
  const end = css.indexOf(';', valueStart);
  if (end === -1) {
    return css;
  }

  return `${css.slice(0, valueStart)} ${value}${css.slice(end)}`;
}

/**
 * tokens.css を生成する
 *
 * @param slug テーマ slug
 * @param overrides 明示トークン上書き
 * @param template ベース tokens.css
 */
export function buildTokensCss(
  slug: string,
  overrides: Partial<Record<ShocotteTokenId, string>> = {},
  template: string = DEFAULT_TOKENS_TEMPLATE,
): string {
  let css = template.replaceAll('.theme-default', `.theme-${slug}`);

  for (const tokenId of Object.keys(
    SHOCOTTE_TOKEN_CSS_VARS,
  ) as ShocotteTokenId[]) {
    const value = overrides[tokenId];
    if (!value) {
      continue;
    }

    css = replaceCssCustomProperty(
      css,
      SHOCOTTE_TOKEN_CSS_VARS[tokenId],
      value,
    );
  }

  return css;
}

/**
 * tokens.css の末尾へ追加 CSS を足す
 *
 * `.theme-default` を `.theme-{slug}` へ置換する。空文字はそのまま返す
 *
 * @param css 生成済み tokens.css
 * @param slug テーマ slug
 * @param extra tokens.append.css の本文
 */
export function appendThemeTokensCss(
  css: string,
  slug: string,
  extra: string,
): string {
  const trimmed = extra.trim();
  if (trimmed === '') {
    return css;
  }

  return `${css}\n${trimmed.replaceAll('.theme-default', `.theme-${slug}`)}\n`;
}

/**
 * 追加 CSS が取込契約を外しているときの violation コード
 *
 * 空は追加なし。セレクタは `.theme-default` から書く。`@import` と NUL は拒否
 *
 * @param extra tokens.append.css の本文
 */
export function tokensAppendViolationCode(extra: string): string | null {
  const trimmed = extra.trim();
  if (trimmed === '') {
    return null;
  }

  if (trimmed.includes('\0')) {
    return 'tokens_append.binary';
  }

  if (/@import\b/i.test(trimmed)) {
    return 'tokens_append.import';
  }

  if (!trimmed.includes('.theme-default')) {
    return 'tokens_append.unscoped';
  }

  return null;
}

/**
 * トークン上書きと追加 CSS を反映した tokens.css を返す
 *
 * @param slug テーマ slug
 * @param overrides 明示トークン上書き
 * @param extra tokens.append.css の本文
 * @param template ベース tokens.css
 */
export function buildEmittedTokensCss(
  slug: string,
  overrides: Partial<Record<ShocotteTokenId, string>> = {},
  extra = '',
  template: string = DEFAULT_TOKENS_TEMPLATE,
): string {
  return appendThemeTokensCss(
    buildTokensCss(slug, overrides, template),
    slug,
    extra,
  );
}
