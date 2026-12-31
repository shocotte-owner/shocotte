import type { PublicTranslateFn } from '@/lib/publicI18nHelpers';
import type { SiteSettings } from '@/lib/siteSettingsShared';
import { match } from 'ts-pattern';

/**
 * 会員パスワード方針の要件文言を連結する
 */
export function memberPasswordRequirementsText(
  settings: SiteSettings,
  t: PublicTranslateFn,
): string {
  const minRaw = settings.memberPasswordMinLength;
  const min = Math.max(6, parseInt(minRaw ?? '8', 10) || 8);
  const requireLetter = settings.memberPasswordRequireLetter === '1';
  const requireNumber = settings.memberPasswordRequireNumber === '1';
  const requireSymbol = settings.memberPasswordRequireSymbol === '1';

  const requirements: string[] = [t('ui.member.password.minLength', { min })];

  if (requireLetter) {
    requirements.push(t('ui.member.password.requireLetter'));
  }
  if (requireNumber) {
    requirements.push(t('ui.member.password.requireNumber'));
  }
  if (requireSymbol) {
    requirements.push(t('ui.member.password.requireSymbol'));
  }

  return requirements.join(t('ui.common.listSeparator'));
}

/** 会員パスワード方針から訪問者向けラベルを生成する */
export function memberPasswordHint(
  settings: SiteSettings,
  t: PublicTranslateFn,
): string {
  const requirements = memberPasswordRequirementsText(settings, t);

  return match(requirements === '')
    .with(true, () => t('ui.common.password'))
    .otherwise(() =>
      t('ui.member.password.labelWithRequirements', { requirements }),
    );
}

/** 新しいパスワード欄のラベル */
export function memberPasswordNewLabel(
  settings: SiteSettings,
  t: PublicTranslateFn,
): string {
  const requirements = memberPasswordRequirementsText(settings, t);

  return match(requirements === '')
    .with(true, () => t('ui.member.resetPassword.newTitle'))
    .otherwise(() =>
      t('ui.member.password.newWithRequirements', { requirements }),
    );
}

/** 会員パスワード欄のプレースホルダ */
export function memberPasswordPlaceholder(
  settings: SiteSettings,
  t: PublicTranslateFn,
): string {
  return memberPasswordRequirementsText(settings, t);
}
