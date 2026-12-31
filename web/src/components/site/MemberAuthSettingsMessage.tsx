import { AlertBanner } from '@/components/AlertBanner';
import { usePublicI18n } from '@/hooks/usePublicI18n';
import {
  isMemberLoginAvailable,
  isMemberMaintenanceEnabled,
  settingFlag,
  type SiteSettings,
} from '@/lib/siteSettingsShared';

/** 会員機能 OFF・メンテナンス時の案内 */
export function MemberAuthSettingsMessage({
  settings,
  purpose = 'generic',
}: {
  settings: SiteSettings;
  /** login: ログイン停止時の案内も出す */
  purpose?: 'generic' | 'login';
}) {
  const { t } = usePublicI18n();

  if (settings.memberEnabled !== undefined && settings.memberEnabled !== '1') {
    return <AlertBanner tone='info' message={t('ui.member.featureDisabled')} />;
  }

  if (isMemberMaintenanceEnabled(settings)) {
    const maintenance =
      settings.memberMaintenanceMessage?.trim() ||
      t('ui.member.maintenanceFallback');

    return <AlertBanner tone='warning' message={maintenance} />;
  }

  if (
    purpose === 'login' &&
    settingFlag(settings.memberEnabled) &&
    !settingFlag(settings.memberLoginEnabled)
  ) {
    return <AlertBanner tone='info' message={t('ui.member.loginDisabled')} />;
  }

  return null;
}

/** 会員ログイン系画面が設定上利用可能か（未ロード時は false） */
export function memberLoginPathAvailable(settings: SiteSettings): boolean {
  return isMemberLoginAvailable(settings);
}

export {
  isMemberLoginAvailable,
  isMemberRegistrationAvailable,
} from '@/lib/siteSettingsShared';
