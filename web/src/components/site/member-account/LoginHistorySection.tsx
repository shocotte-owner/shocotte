import { getApiErrorState } from '@/hooks/useAdminList';
import { usePublicI18n } from '@/hooks/usePublicI18n';
import {
  fetchMemberLoginHistory,
  type MemberLoginHistoryEvent,
} from '@/lib/browserClient';
import { formatVisitorDateTime } from '@/lib/formatVisitorDateTime';
import { useEffect, useState } from 'react';

/** ログイン履歴テーブル本体（IP は会員には表示しない） */
function LoginHistoryTable({
  events,
  locale,
  emptyDash,
  whenLabel,
  deviceLabel,
}: {
  events: MemberLoginHistoryEvent[];
  locale: string;
  emptyDash: string;
  whenLabel: string;
  deviceLabel: string;
}) {
  return (
    <div className='overflow-x-auto'>
      <table className='w-full min-w-[16rem] text-left text-sm'>
        <thead>
          <tr className='border-b border-border text-muted'>
            <th className='py-2 pr-3 font-medium'>{whenLabel}</th>
            <th className='py-2 font-medium'>{deviceLabel}</th>
          </tr>
        </thead>
        <tbody>
          {events.map((row) => (
            <tr
              key={`${row.loggedInAt}-${row.clientSummary}`}
              className='border-b border-border/60'
            >
              <td className='whitespace-nowrap py-2 pr-3'>
                {formatVisitorDateTime(row.loggedInAt, locale)}
              </td>
              <td className='py-2'>{row.clientSummary || emptyDash}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** ログイン履歴の状態表示 */
function LoginHistoryBody({
  loading,
  error,
  events,
  locale,
  emptyDash,
  whenLabel,
  deviceLabel,
  loadingLabel,
  emptyLabel,
}: {
  loading: boolean;
  error: string | null;
  events: MemberLoginHistoryEvent[] | null;
  locale: string;
  emptyDash: string;
  whenLabel: string;
  deviceLabel: string;
  loadingLabel: string;
  emptyLabel: string;
}) {
  if (loading) {
    return <p className='text-sm text-muted'>{loadingLabel}</p>;
  }
  if (error) {
    return <p className='text-sm text-red-600'>{error}</p>;
  }
  if (events === null || events.length === 0) {
    return <p className='text-sm text-muted'>{emptyLabel}</p>;
  }
  return (
    <LoginHistoryTable
      events={events}
      locale={locale}
      emptyDash={emptyDash}
      whenLabel={whenLabel}
      deviceLabel={deviceLabel}
    />
  );
}

/** ログイン履歴セクション */
export function LoginHistorySection() {
  const { t, locale } = usePublicI18n();
  const [events, setEvents] = useState<MemberLoginHistoryEvent[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMemberLoginHistory()
      .then((rows) => {
        setEvents(rows);
        setError(null);
      })
      .catch((err) => {
        setError(getApiErrorState(err).banner);
        setEvents(null);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <section className='space-y-3 rounded border border-border p-4'>
      <h2 className='font-semibold'>
        {t('ui.member.account.loginHistoryTitle')}
      </h2>
      <LoginHistoryBody
        loading={loading}
        error={error}
        events={events}
        locale={locale}
        emptyDash={t('ui.common.emptyDash')}
        whenLabel={t('ui.member.account.loginHistoryWhen')}
        deviceLabel={t('ui.member.account.loginHistoryDevice')}
        loadingLabel={t('ui.common.loading')}
        emptyLabel={t('ui.member.account.loginHistoryEmpty')}
      />
    </section>
  );
}
