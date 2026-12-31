import { NavLinkFields } from '@/components/admin/nav-settings/NavLinkFields';
import { linkToDropdown } from '@/components/admin/nav-settings/navItemConvert';
import { AdminButton, AdminIconActionButton } from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import type { SiteNavItem, SiteNavLink } from '@/lib/siteMetadata';

/** トップレベル通常リンク行 */
export function NavLinkRow({
  item,
  onChange,
  onRemove,
  disabled,
  hrefListId,
}: {
  item: SiteNavLink;
  onChange: (item: SiteNavItem) => void;
  onRemove: () => void;
  disabled?: boolean;
  hrefListId?: string;
}) {
  const { t } = useAdminI18n();

  return (
    <div className='space-y-3 rounded border border-slate-300 bg-slate-50 p-3'>
      <p className='text-xs font-semibold text-slate-500'>
        {t('ui.settings.navKindLink')}
      </p>
      <div className='grid gap-3 md:grid-cols-[1fr_1fr]'>
        <NavLinkFields
          label={item.label}
          href={item.href}
          onLabelChange={(label) => onChange({ ...item, label })}
          onHrefChange={(href) => onChange({ ...item, href })}
          disabled={disabled}
          hrefListId={hrefListId}
        />
      </div>
      <div className='flex flex-col gap-2 sm:flex-row sm:flex-wrap'>
        <AdminButton
          type='button'
          variant='secondary'
          className='w-full sm:w-auto'
          onClick={() => onChange(linkToDropdown(item))}
          disabled={disabled}
        >
          {t('ui.settings.navConvertToDropdown')}
        </AdminButton>
        <AdminIconActionButton
          action='delete'
          onClick={onRemove}
          disabled={disabled}
        />
      </div>
    </div>
  );
}
