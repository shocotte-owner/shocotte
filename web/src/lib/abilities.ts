import type { Ability, Session } from './types';

/**
 * ability を持っているか（公開/管理の UI 出し分けの唯一の判定材料）
 *
 * モジュール非依存: session.abilities はコアの AuthorizationGate が返す正で、
 * standard は FixedRoleGate、authority は RbacGate が埋める
 */
export function hasAbility(session: Session, ability: Ability): boolean {
  return session.abilities.includes(ability);
}

/**
 * バックエンド管理画面へアクセス可能か
 */
export function canAccessBackend(session: Session): boolean {
  return session.user?.canAccessBackend === true;
}
