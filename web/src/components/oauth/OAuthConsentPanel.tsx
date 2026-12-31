import { AdminFormAlerts } from '@/components/admin/AdminFormAlerts';
import { AdminButton } from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { getApiErrorState } from '@/hooks/useAdminList';
import {
  approveOAuthAuthorization,
  denyOAuthAuthorization,
  previewOAuthAuthorization,
  type OAuthConsentPayload,
} from '@/lib/browserClient';
import { useEffect, useState } from 'react';
import { match } from 'ts-pattern';

/** 同意パネル */
export function OAuthConsentPanel({ queryString }: { queryString: string }) {
  const { t } = useAdminI18n();
  const [consent, setConsent] = useState<OAuthConsentPayload | null>(null);
  const [banner, setBanner] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    /** 同意 payload を読み込む */
    async function load() {
      setLoading(true);
      setBanner(null);
      try {
        const payload = await previewOAuthAuthorization(queryString);
        if (!cancelled) {
          setConsent(payload);
        }
      } catch (err) {
        if (!cancelled) {
          const parsed = getApiErrorState(err, t);
          setBanner(parsed.banner || t('ui.oauth.loadFailed'));
          setConsent(null);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void load();

    return () => {
      cancelled = true;
    };
  }, [queryString, t]);

  /** 許可または拒否 */
  async function decide(kind: 'allow' | 'deny') {
    if (consent === null) {
      return;
    }
    setBusy(true);
    setBanner(null);
    try {
      const decision = await match(kind)
        .with('allow', () => approveOAuthAuthorization(consent.authorizationId))
        .with('deny', () => denyOAuthAuthorization(consent.authorizationId))
        .exhaustive();
      window.location.assign(decision.redirectUri);
    } catch (err) {
      const parsed = getApiErrorState(err, t);
      setBanner(parsed.banner);
      setBusy(false);
    }
  }

  if (loading) {
    return <p className='text-sm text-slate-600'>{t('ui.oauth.busy')}</p>;
  }

  if (consent === null) {
    return <AdminFormAlerts banner={banner ?? t('ui.oauth.invalidRequest')} />;
  }

  return (
    <OAuthConsentDetails
      consent={consent}
      banner={banner}
      busy={busy}
      onDecide={decide}
    />
  );
}

/** 同意内容の表示と操作 */
function OAuthConsentDetails({
  consent,
  banner,
  busy,
  onDecide,
}: {
  consent: OAuthConsentPayload;
  banner: string | null;
  busy: boolean;
  onDecide: (kind: 'allow' | 'deny') => void;
}) {
  const { t } = useAdminI18n();
  const resourceLabel = match(consent.resourceKind)
    .with('theme', () => t('ui.oauth.resourceTheme'))
    .with('content', () => t('ui.oauth.resourceContent'))
    .otherwise(() => consent.resourceKind);

  return (
    <div className='space-y-4'>
      <AdminFormAlerts banner={banner} />
      <dl className='space-y-3 text-sm'>
        <div>
          <dt className='font-medium text-slate-700'>
            {t('ui.oauth.clientLabel')}
          </dt>
          <dd className='mt-1 text-slate-900'>{consent.clientName}</dd>
        </div>
        <div>
          <dt className='font-medium text-slate-700'>
            {t('ui.oauth.resourceLabel')}
          </dt>
          <dd className='mt-1 text-slate-900'>{resourceLabel}</dd>
        </div>
        <div>
          <dt className='font-medium text-slate-700'>
            {t('ui.oauth.scopesHeading')}
          </dt>
          <dd className='mt-1'>
            <ul className='list-disc space-y-1 pl-5 text-slate-900'>
              {consent.scopes.map((scope) => (
                <li key={scope.id}>{scope.description}</li>
              ))}
            </ul>
          </dd>
        </div>
      </dl>
      {consent.publishRequested && (
        <AdminFormAlerts
          banner={
            consent.userCanPublish
              ? t('ui.oauth.publishRequested')
              : t('ui.oauth.publishAbilityMissing')
          }
          tone='info'
        />
      )}
      <div className='flex flex-col gap-2 sm:flex-row sm:justify-end'>
        <AdminButton
          type='button'
          variant='secondary'
          className='w-full sm:w-auto'
          disabled={busy}
          onClick={() => onDecide('deny')}
        >
          {busy ? t('ui.oauth.busy') : t('ui.oauth.deny')}
        </AdminButton>
        <AdminButton
          type='button'
          className='w-full sm:w-auto'
          disabled={busy}
          onClick={() => onDecide('allow')}
        >
          {busy ? t('ui.oauth.busy') : t('ui.oauth.allow')}
        </AdminButton>
      </div>
    </div>
  );
}
