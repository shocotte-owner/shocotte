import { NavDropdownChildren } from '@/components/admin/nav-settings/NavDropdownChildren';
import { dropdownToLink } from '@/components/admin/nav-settings/navItemConvert';
import {
  AdminButton,
  AdminIconActionButton,
  AdminInput,
  AdminLabel,
} from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import type { SiteNavDropdown, SiteNavItem } from '@/lib/siteMetadata';
import { useId } from 'react';

/** プルダウン行（見出し + 子リンク） */
export function NavDropdownRow({
  item,
  onChange,
  onRemove,
  disabled,
  hrefListId,
}: {
  item: SiteNavDropdown;
  onChange: (item: SiteNavItem) => void;
  onRemove: () => void;
  disabled?: boolean;
  hrefListId?: string;
}) {
  const { t } = useAdminI18n();
  const headingId = useId();

  return (
    <div className='space-y-3 rounded border border-slate-300 bg-slate-50 p-3'>
      <p className='text-xs font-semibold text-slate-500'>
        {t('ui.settings.navKindDropdown')}
      </p>
      <div>
        <AdminLabel htmlFor={headingId}>
          {t('ui.settings.navDropdownHeading')}
        </AdminLabel>
        <p className='mt-1 text-xs text-slate-500'>
          {t('ui.settings.navDropdownHeadingHint')}
        </p>
        <AdminInput
          id={headingId}
          value={item.label}
          onChange={(e) => onChange({ ...item, label: e.target.value })}
          disabled={disabled}
          className='mt-2'
        />
      </div>
      <NavDropdownChildren
        links={item.children}
        onChange={(children) => onChange({ ...item, children })}
        disabled={disabled}
        hrefListId={hrefListId}
      />
      <div className='flex flex-col gap-2 sm:flex-row sm:flex-wrap'>
        <AdminButton
          type='button'
          variant='secondary'
          className='w-full sm:w-auto'
          onClick={() => onChange(dropdownToLink(item))}
          disabled={disabled}
        >
          {t('ui.settings.navConvertToLink')}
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
