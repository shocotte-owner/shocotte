import { AdminPanel } from '@/components/admin/ui';
import type { AdminTranslateFn } from '@/lib/adminI18nHelpers';

/**
 * 管理注文詳細の購入者自由入力（読取専用）
 *
 * @param buyerNote 購入者メモ
 * @param t         翻訳
 */
export function EcOrderBuyerNotePanel({
  buyerNote,
  t,
}: {
  buyerNote: string | null;
  t: AdminTranslateFn;
}) {
  const text = buyerNote?.trim() ?? '';

  return (
    <AdminPanel title={t('ui.ec.orderBuyerNote')}>
      <div className='mt-3'>
        {text !== '' ? (
          <p className='whitespace-pre-wrap text-sm text-zinc-800'>{text}</p>
        ) : (
          <p className='text-sm text-slate-500'>
            {t('ui.ec.orderBuyerNoteEmpty')}
          </p>
        )}
      </div>
    </AdminPanel>
  );
}
