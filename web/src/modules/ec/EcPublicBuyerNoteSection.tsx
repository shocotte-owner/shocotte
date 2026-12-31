import type { PublicTranslateFn } from '@/lib/publicI18nHelpers';

/**
 * 公開注文の購入者メモ（空なら何も出さない）
 *
 * @param buyerNote メモ
 * @param t         翻訳
 */
export function EcPublicBuyerNoteSection({
  buyerNote,
  t,
}: {
  buyerNote: string | null;
  t: PublicTranslateFn;
}) {
  if (buyerNote === null || buyerNote.trim() === '') {
    return null;
  }

  return (
    <section className='space-y-2'>
      <h2 className='text-lg font-semibold'>{t('ui.ec.checkoutBuyerNote')}</h2>
      <p className='whitespace-pre-wrap rounded border border-border px-4 py-3 text-sm'>
        {buyerNote}
      </p>
    </section>
  );
}
