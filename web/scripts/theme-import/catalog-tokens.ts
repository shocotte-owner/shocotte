/** 部品 HTML から抽出可能なコアデザイントークン ID */
export type ShocotteTokenId =
  | 'background'
  | 'foreground'
  | 'muted'
  | 'accent'
  | 'accent-foreground'
  | 'border'
  | 'font-sans';

/** 登録済みトークン ID 一覧（default/tokens.css と整合） */
export const THEME_SHOCOTTE_TOKEN_IDS: readonly ShocotteTokenId[] = [
  'background',
  'foreground',
  'muted',
  'accent',
  'accent-foreground',
  'border',
  'font-sans',
] as const;

/** トークン ID → tokens.css の --shocotte-* 変数名 */
export const SHOCOTTE_TOKEN_CSS_VARS: Record<ShocotteTokenId, string> = {
  background: '--shocotte-background',
  foreground: '--shocotte-foreground',
  muted: '--shocotte-muted',
  accent: '--shocotte-accent',
  'accent-foreground': '--shocotte-accent-foreground',
  border: '--shocotte-border',
  'font-sans': '--shocotte-font-sans',
};

/** 未指定時の tokens.css 既定値（`default` テーマの `tokens.css` と同値） */
export const THEME_SHOCOTTE_TOKEN_DEFAULTS: Record<ShocotteTokenId, string> = {
  background: '#ffffff',
  foreground: '#171717',
  muted: '#6b7280',
  accent: '#2563eb',
  'accent-foreground': '#ffffff',
  border: '#e5e7eb',
  'font-sans': "system-ui, -apple-system, 'Segoe UI', sans-serif",
};

/** 登録済みトークン ID か */
export function isKnownShocotteTokenId(
  tokenId: string,
): tokenId is ShocotteTokenId {
  return (THEME_SHOCOTTE_TOKEN_IDS as readonly string[]).includes(tokenId);
}
