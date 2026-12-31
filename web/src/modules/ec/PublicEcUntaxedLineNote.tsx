/**
 * 不課税の行に添える文言（税率の欄が無い明細で、不課税の行だけに出す）
 *
 * @param untaxed 不課税の行か
 * @param t       公開翻訳
 */
export function PublicEcUntaxedLineNote({
  untaxed,
  t,
}: {
  untaxed: boolean;
  t: (key: string) => string;
}) {
  if (!untaxed) {
    return null;
  }

  return <p className='text-sm text-muted'>{t('ui.ec.taxOutsideScope')}</p>;
}
