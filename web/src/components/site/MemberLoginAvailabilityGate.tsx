import { MemberAuthSettingsMessage } from '@/components/site/MemberAuthSettingsMessage';
import { MemberPublicSettingsLoadError } from '@/components/site/MemberPublicSettingsLoadError';
import { usePublicI18n } from '@/hooks/usePublicI18n';
import { usePublicSettingsLoad } from '@/hooks/usePublicSettingsLoad';
import { memberAuthGateView } from '@/lib/publicSettingsLoadStatus';
import type { ReactNode } from 'react';
import { match } from 'ts-pattern';

/**
 * 会員ログインが設定上使えると分かるまで children を出さない
 *
 * @param children ログイン可能なときの本文
 */
export function MemberLoginAvailabilityGate({
  children,
}: {
  children: ReactNode;
}) {
  const { status, retry } = usePublicSettingsLoad();
  const { t } = usePublicI18n();

  return match(memberAuthGateView(status))
    .with('loading', () => (
      <p className='text-center'>{t('ui.common.loading')}</p>
    ))
    .with('error', () => <MemberPublicSettingsLoadError onRetry={retry} />)
    .with('unavailable', () => (
      <div className='mx-auto max-w-sm space-y-4'>
        <MemberAuthSettingsMessage
          settings={status.kind === 'ready' ? status.settings : {}}
          purpose='login'
        />
      </div>
    ))
    .with('available', () => children)
    .exhaustive();
}
