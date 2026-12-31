import { NavLinkFields } from '@/components/admin/nav-settings/NavLinkFields';
import { AdminButton, AdminIconActionButton } from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import type { SiteNavLink } from '@/lib/siteMetadata';

/** プルダウンの子リンク一覧 */
export function NavDropdownChildren({
  links,
  onChange,
  disabled,
  hrefListId,
}: {
  links: SiteNavLink[];
  onChange: (links: SiteNavLink[]) => void;
  disabled?: boolean;
  hrefListId?: string;
}) {
  const { t } = useAdminI18n();

  /** 1 件更新 */
  function updateChild(index: number, child: SiteNavLink) {
    onChange(links.map((c, i) => (i === index ? child : c)));
  }

  /** 追加 */
  function addChild() {
    onChange([...links, { type: 'link', label: '', href: '/' }]);
  }

  /** 削除 */
  function removeChild(index: number) {
    const next = links.filter((_, i) => i !== index);
    onChange(next.length > 0 ? next : [{ type: 'link', label: '', href: '/' }]);
  }

  return (
    <div className='space-y-2 border-l-2 border-slate-200 pl-3'>
      <p className='text-xs font-semibold text-slate-500'>
        {t('ui.settings.navDropdownChildren')}
      </p>
      {links.map((child, index) => (
        <div
          key={index}
          className='grid gap-2 rounded border border-dashed border-slate-300 bg-white p-3 md:grid-cols-[1fr_1fr_auto]'
        >
          <NavLinkFields
            label={child.label}
            href={child.href}
            onLabelChange={(label) => updateChild(index, { ...child, label })}
            onHrefChange={(href) => updateChild(index, { ...child, href })}
            disabled={disabled}
            hrefListId={hrefListId}
          />
          <div className='flex items-end'>
            <AdminIconActionButton
              action='delete'
              onClick={() => removeChild(index)}
              disabled={disabled}
            />
          </div>
        </div>
      ))}
      <AdminButton
        type='button'
        variant='secondary'
        className='w-full sm:w-auto'
        onClick={addChild}
        disabled={disabled}
      >
        {t('ui.settings.addNavChildLink')}
      </AdminButton>
    </div>
  );
}
