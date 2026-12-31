/**
 * チェックアウトの注文確定ボタン
 *
 * @param disabled        無効化
 * @param placeLabel      確定ボタン文言
 * @param legalNoticeHtml 注文確定前の案内。空なら出さない
 */
export function EcCheckoutFormActions({
  disabled,
  placeLabel,
  legalNoticeHtml,
}: {
  disabled: boolean;
  placeLabel: string;
  legalNoticeHtml: string;
}) {
  return (
    <div className='space-y-4'>
      {legalNoticeHtml !== '' ? (
        <div
          className='prose prose-sm max-w-none text-sm'
          dangerouslySetInnerHTML={{ __html: legalNoticeHtml }}
        />
      ) : null}
      <div className='flex flex-col gap-3 sm:flex-row sm:flex-wrap'>
        <button
          type='submit'
          disabled={disabled}
          className='w-full rounded bg-accent px-4 py-2 text-sm font-medium text-white disabled:opacity-50 sm:w-auto'
        >
          {placeLabel}
        </button>
      </div>
    </div>
  );
}
