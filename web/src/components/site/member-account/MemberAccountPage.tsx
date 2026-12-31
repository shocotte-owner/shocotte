import { LocalizedPublicLink } from '@/components/site/LocalizedPublicLink';
import { MemberLegalReconsentPanel } from '@/components/site/MemberLegalReconsentPanel';
import { LoginHistorySection } from '@/components/site/member-account/LoginHistorySection';
import { MemberEcAccountLinksSection } from '@/components/site/member-account/MemberEcAccountLinksSection';
import { PasswordSection } from '@/components/site/member-account/PasswordSection';
import { ProfileSection } from '@/components/site/member-account/ProfileSection';
import { WithdrawSection } from '@/components/site/member-account/WithdrawSection';
import { getApiErrorState } from '@/hooks/useAdminList';
import { usePublicI18n } from '@/hooks/usePublicI18n';
import { fetchPublicSettings, getMemberProfile } from '@/lib/browserClient';
import {
  loginUserRequiresLegalReconsent,
  mandatedLegalVersionFromUser,
} from '@/lib/memberRegistrationLegalReconsent';
import { settingFlag, type SiteSettings } from '@/lib/siteSettingsShared';
import type { AuthUser } from '@/lib/types';
import { useEffect, useState } from 'react';

/** 会員マイページの読み込み失敗・未ログイン表示 */
function MemberAccountLoadError({ error }: { error: string | null }) {
  const { t } = usePublicI18n();

  return (
    <div className='mx-auto max-w-lg space-y-4 text-center'>
      <p className='text-red-600'>{error ?? t('ui.member.login.required')}</p>
      <LocalizedPublicLink
        href='/member/login'
        className='text-accent hover:underline'
      >
        {t('ui.member.login.action')}
      </LocalizedPublicLink>
    </div>
  );
}

/** 会員マイページ本体（プロフィール取得済み） */
function MemberAccountLoaded({
  profile,
  publicSettings,
  hideTitle,
  onProfileUpdated,
}: {
  profile: AuthUser;
  publicSettings: SiteSettings;
  hideTitle: boolean;
  onProfileUpdated: (user: AuthUser) => void;
}) {
  const { t } = usePublicI18n();
  const showLoginHistory = settingFlag(
    publicSettings.memberLoginHistoryEnabled,
  );

  const mandatedVersion = mandatedLegalVersionFromUser(profile);
  if (loginUserRequiresLegalReconsent(profile) && mandatedVersion !== null) {
    return (
      <div className='mx-auto max-w-lg'>
        <MemberLegalReconsentPanel
          version={mandatedVersion}
          onCompleted={onProfileUpdated}
        />
      </div>
    );
  }

  return (
    <div className='mx-auto max-w-lg space-y-6'>
      {hideTitle ? null : (
        <h1 className='text-xl font-bold'>{t('ui.member.account.title')}</h1>
      )}
      <ProfileSection profile={profile} onUpdated={onProfileUpdated} />
      <MemberEcAccountLinksSection />
      <PasswordSection settings={publicSettings} />
      {showLoginHistory ? <LoginHistorySection /> : null}
      <WithdrawSection />
    </div>
  );
}

/** 会員マイページの props */
export type MemberAccountPageProps = {
  /** 部品 HTML 側に見出しがあるとき true */
  hideTitle?: boolean;
};

/** 会員マイページ（client エントリ） */
export function MemberAccountPage({
  hideTitle = false,
}: MemberAccountPageProps) {
  const { t } = usePublicI18n();
  const [profile, setProfile] = useState<AuthUser | null>(null);
  const [publicSettings, setPublicSettings] = useState<SiteSettings>({});
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([getMemberProfile(), fetchPublicSettings()])
      .then(([user, settings]) => {
        setProfile(user);
        setPublicSettings(settings as SiteSettings);
      })
      .catch((err) => {
        setError(getApiErrorState(err).banner);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <p className='text-center'>{t('ui.common.loading')}</p>;
  }

  if (error || !profile) {
    return <MemberAccountLoadError error={error} />;
  }

  return (
    <MemberAccountLoaded
      profile={profile}
      publicSettings={publicSettings}
      hideTitle={hideTitle}
      onProfileUpdated={setProfile}
    />
  );
}
