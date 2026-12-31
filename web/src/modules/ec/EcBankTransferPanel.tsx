import type { PublicEcBankTransfer } from '@/lib/ecOrder';
import { sanitizeHtml } from '@/lib/html';

/**
 * 振込案内の表示
 *
 * @param bankTransfer 振込案内
 * @param t            翻訳
 */
export async function EcBankTransferPanel({
  bankTransfer,
  t,
}: {
  bankTransfer: PublicEcBankTransfer;
  t: (key: string) => string;
}) {
  const rows: { label: string; value: string }[] = [
    { label: t('ui.ec.bankName'), value: bankTransfer.bankName },
    { label: t('ui.ec.bankBranch'), value: bankTransfer.branchName },
    { label: t('ui.ec.bankAccountType'), value: bankTransfer.accountType },
    { label: t('ui.ec.bankAccountNumber'), value: bankTransfer.accountNumber },
    { label: t('ui.ec.bankAccountHolder'), value: bankTransfer.accountHolder },
  ].filter((row) => row.value.trim() !== '');
  const instructionsHtml = await sanitizeHtml(bankTransfer.instructions);

  return (
    <section className='space-y-3 rounded border border-border p-4'>
      <h2 className='text-lg font-semibold'>
        {t('ui.ec.bankTransferHeading')}
      </h2>
      {rows.length === 0 && instructionsHtml.trim() === '' ? (
        <p className='text-sm text-muted'>{t('ui.ec.bankTransferEmpty')}</p>
      ) : (
        <dl className='space-y-2 text-sm'>
          {rows.map((row) => (
            <div
              key={row.label}
              className='flex flex-col gap-0.5 sm:flex-row sm:justify-between sm:gap-4'
            >
              <dt className='text-muted'>{row.label}</dt>
              <dd className='font-medium sm:text-right'>{row.value}</dd>
            </div>
          ))}
        </dl>
      )}
      {instructionsHtml.trim() !== '' ? (
        <div
          className='text-sm'
          dangerouslySetInnerHTML={{ __html: instructionsHtml }}
        />
      ) : null}
    </section>
  );
}
