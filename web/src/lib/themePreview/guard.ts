import { canAccessBackend, hasAbility } from '@/lib/abilities';
import type { Ability, Session } from '@/lib/types';

/** テーマプレビューで要求する ability */
export type ThemePreviewAbility = Extract<
  Ability,
  'articles.manage' | 'pages.manage' | 'settings.manage' | 'top.manage'
>;

/**
 * テーマプレビュー URL を開いてよいか
 *
 * @param session 現在セッション
 * @param ability 対象リソースの ability
 */
export function canOpenThemePreview(
  session: Session,
  ability: ThemePreviewAbility,
): boolean {
  return canAccessBackend(session) && hasAbility(session, ability);
}

/**
 * 固定ページ系テーマプレビュー（pages または settings）を開いてよいか
 *
 * @param session 現在セッション
 */
export function canOpenPageThemePreview(session: Session): boolean {
  return (
    canOpenThemePreview(session, 'pages.manage') ||
    canOpenThemePreview(session, 'settings.manage')
  );
}
