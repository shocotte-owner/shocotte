import { AdminInput, AdminLabel } from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { useId } from 'react';

/** ナビの表示名・URL 入力 */
export function NavLinkFields({
  label,
  href,
  onLabelChange,
  onHrefChange,
  disabled,
  hrefListId,
}: {
  label: string;
  href: string;
  onLabelChange: (value: string) => void;
  onHrefChange: (value: string) => void;
  disabled?: boolean;
  hrefListId?: string;
}) {
  const { t } = useAdminI18n();
  const labelId = useId();
  const hrefId = useId();

  return (
    <>
      <div>
        <AdminLabel htmlFor={labelId}>
          {t('ui.settings.navDisplayName')}
        </AdminLabel>
        <AdminInput
          id={labelId}
          value={label}
          onChange={(e) => onLabelChange(e.target.value)}
          disabled={disabled}
          className='mt-1'
        />
      </div>
      <div>
        <AdminLabel htmlFor={hrefId}>{t('ui.common.linkFromRoot')}</AdminLabel>
        <AdminInput
          id={hrefId}
          value={href}
          onChange={(e) => onHrefChange(e.target.value)}
          disabled={disabled}
          className='mt-1'
          list={hrefListId}
          autoComplete='off'
        />
      </div>
    </>
  );
}
