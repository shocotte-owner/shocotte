import type { PublicTranslateFn } from '@/lib/publicI18nHelpers';
import { match } from 'ts-pattern';

/** 会員ログインのメール確認クエリから出すフラッシュ */
export type MemberLoginVerifiedFlash = {
  flash: string | null;
  tone: 'success' | 'error';
};

/**
 * verified クエリ（`1` / `0` のみ）をフラッシュへ写す
 *
 * @param verified URL の verified 値
 * @param t 公開 UI 翻訳関数
 */
export function memberLoginVerifiedFlash(
  verified: string | null,
  t: PublicTranslateFn,
): MemberLoginVerifiedFlash {
  return match(verified)
    .with('1', () => ({
      flash: t('ui.member.flash.emailVerified'),
      tone: 'success' as const,
    }))
    .with('0', () => ({
      flash: t('ui.member.flash.emailVerifyInvalid'),
      tone: 'error' as const,
    }))
    .otherwise(() => ({
      flash: null,
      tone: 'success' as const,
    }));
}
