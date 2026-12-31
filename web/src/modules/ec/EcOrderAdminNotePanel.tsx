import { AdminButton, AdminPanel, AdminTextarea } from '@/components/admin/ui';
import type { AdminTranslateFn } from '@/lib/adminI18nHelpers';
import { useEffect, useState } from 'react';

/**
 * 注文詳細下部の運用者備考（状態は変えない）
 */
export function EcOrderAdminNotePanel({
  orderId,
  adminNote,
  busy,
  t,
  onSave,
}: {
  orderId: number;
  adminNote: string | null;
  busy: boolean;
  t: AdminTranslateFn;
  onSave: (note: string) => Promise<void>;
}) {
  const [draft, setDraft] = useState(adminNote ?? '');

  useEffect(() => {
    setDraft(adminNote ?? '');
  }, [orderId, adminNote]);

  return (
    <AdminPanel title={t('ui.ec.orderAdminNote')}>
      <p className='mt-2 text-sm text-slate-600'>
        {t('ui.ec.orderAdminNoteHelp')}
      </p>
      <div className='mt-3 space-y-3'>
        <AdminTextarea
          id='ec-order-admin-note'
          rows={5}
          value={draft}
          disabled={busy}
          aria-label={t('ui.ec.orderAdminNote')}
          onChange={(e) => setDraft(e.target.value)}
        />
        <AdminButton
          type='button'
          variant='secondary'
          className='w-full sm:w-auto'
          disabled={busy}
          onClick={() => void onSave(draft)}
        >
          {busy ? t('ui.confirm.processing') : t('ui.ec.orderAdminNoteSave')}
        </AdminButton>
      </div>
    </AdminPanel>
  );
}
