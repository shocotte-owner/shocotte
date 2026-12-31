import { useAdminI18n } from '@/hooks/useAdminI18n';
import { adminQrMarkup } from '@/lib/adminQrMarkup';

/** ローカル QR と手入力鍵、本人保管用コードの共通表示 */
export function AdminAuthenticationMaterial({
  qrSvg,
  manualKey,
  recoveryCodes,
}: {
  qrSvg?: string | null;
  manualKey?: string | null;
  recoveryCodes?: string[] | null;
}) {
  const { t } = useAdminI18n();
  const qr = adminQrMarkup(qrSvg);
  const codes = recoveryCodes ?? [];
  return (
    <div className='space-y-3'>
      {qr !== null && (
        <div
          className='mx-auto w-full max-w-[240px] [&_svg]:h-auto [&_svg]:w-full'
          role='img'
          aria-label={t('ui.auth.qrLabel')}
          dangerouslySetInnerHTML={{ __html: qr }}
        />
      )}
      {manualKey && (
        <p className='break-all text-sm'>
          <span className='font-medium'>{t('ui.auth.manualKeyLabel')}</span>
          <span className='mt-1 block font-mono'>{manualKey}</span>
        </p>
      )}
      {codes.length > 0 && (
        <div className='space-y-2'>
          <p className='text-sm font-medium'>
            {t('ui.auth.recoveryCodesTitle')}
          </p>
          <p className='text-sm text-slate-600'>
            {t('ui.auth.recoveryCodesHint')}
          </p>
          <ul className='grid grid-cols-1 gap-1 text-sm'>
            {codes.map((code) => (
              <li key={code} className='break-all font-mono'>
                {code}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
