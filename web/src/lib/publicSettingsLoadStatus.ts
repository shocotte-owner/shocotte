import {
  isMemberLoginAvailable,
  type SiteSettings,
} from '@/lib/siteSettingsShared';
import { match } from 'ts-pattern';

/** 公開設定の読み込み状態 */
export type PublicSettingsLoadStatus =
  | { kind: 'loading' }
  | { kind: 'error' }
  | { kind: 'ready'; settings: SiteSettings };

/** 会員ログイン導線の出し分け */
export type MemberAuthGateView =
  'loading' | 'error' | 'unavailable' | 'available';

/**
 * ログイン導線を出してよいか
 *
 * 設定不明（error）ではフォームを出さない
 *
 * @param status 読み込み状態
 */
export function memberAuthGateView(
  status: PublicSettingsLoadStatus,
): MemberAuthGateView {
  return match(status)
    .with({ kind: 'loading' }, () => 'loading' as const)
    .with({ kind: 'error' }, () => 'error' as const)
    .with({ kind: 'ready' }, ({ settings }) =>
      isMemberLoginAvailable(settings)
        ? ('available' as const)
        : ('unavailable' as const),
    )
    .exhaustive();
}
