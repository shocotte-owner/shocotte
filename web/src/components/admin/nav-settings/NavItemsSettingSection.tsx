import { NavDropdownRow } from '@/components/admin/nav-settings/NavDropdownRow';
import { NavLinkRow } from '@/components/admin/nav-settings/NavLinkRow';
import {
  NAV_HREF_SUGGESTIONS_LIST_ID,
  type NavHrefSuggestion,
} from '@/components/admin/nav-settings/navHrefSuggestions';
import { useNavHrefSuggestions } from '@/components/admin/nav-settings/useNavHrefSuggestions';
import {
  AdminButton,
  AdminFieldError,
  AdminPageSection,
} from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { DEFAULT_SITE_NAV_ITEMS, type SiteNavItem } from '@/lib/siteNavItems';
import { settingFieldError } from '@/lib/validationErrors';
import { match } from 'ts-pattern';

export const NAV_ITEMS_KEY = 'navItems';

/** サジェスト datalist */
function NavHrefSuggestionsDatalist({
  suggestions,
}: {
  suggestions: NavHrefSuggestion[];
}) {
  return (
    <datalist id={NAV_HREF_SUGGESTIONS_LIST_ID}>
      {suggestions.map((item) => (
        <option key={item.href} value={item.href} label={item.label} />
      ))}
    </datalist>
  );
}

/** 公開サイトナビ設定（編集中 locale の label を表示） */
export function NavItemsSettingSection({
  items,
  onItemsChange,
  disabled,
  fieldErrors = {},
}: {
  items: SiteNavItem[];
  onItemsChange: (items: SiteNavItem[]) => void;
  disabled?: boolean;
  fieldErrors?: Record<string, string>;
}) {
  const { t } = useAdminI18n();
  const suggestions = useNavHrefSuggestions();

  /** 1 件置換 */
  function replaceItem(index: number, item: SiteNavItem) {
    onItemsChange(items.map((current, i) => (i === index ? item : current)));
  }

  /** リンク行を追加 */
  function addLink() {
    onItemsChange([...items, { type: 'link', label: '', href: '/' }]);
  }

  /** プルダウンを追加 */
  function addMenu() {
    onItemsChange([
      ...items,
      {
        type: 'dropdown',
        label: '',
        children: [{ type: 'link', label: '', href: '/' }],
      },
    ]);
  }

  /** 行削除 */
  function removeItem(index: number) {
    const next = items.filter((_, i) => i !== index);
    onItemsChange(next.length > 0 ? next : DEFAULT_SITE_NAV_ITEMS);
  }

  return (
    <AdminPageSection
      title={t('ui.settings.publicNavigation')}
      description={t('ui.settings.publicNavigationDescription')}
    >
      <AdminFieldError
        message={settingFieldError(fieldErrors, NAV_ITEMS_KEY)}
      />
      <NavHrefSuggestionsDatalist suggestions={suggestions} />
      <div className='space-y-3'>
        {items.map((item, index) =>
          match(item)
            .with({ type: 'link' }, (link) => (
              <NavLinkRow
                key={index}
                item={link}
                onChange={(next) => replaceItem(index, next)}
                onRemove={() => removeItem(index)}
                disabled={disabled}
                hrefListId={NAV_HREF_SUGGESTIONS_LIST_ID}
              />
            ))
            .with({ type: 'dropdown' }, (dropdown) => (
              <NavDropdownRow
                key={index}
                item={dropdown}
                onChange={(next) => replaceItem(index, next)}
                onRemove={() => removeItem(index)}
                disabled={disabled}
                hrefListId={NAV_HREF_SUGGESTIONS_LIST_ID}
              />
            ))
            .exhaustive(),
        )}
        <div className='flex flex-col gap-2 sm:flex-row sm:flex-wrap'>
          <AdminButton
            type='button'
            variant='secondary'
            className='w-full sm:w-auto'
            onClick={addLink}
            disabled={disabled}
          >
            {t('ui.common.addLink')}
          </AdminButton>
          <AdminButton
            type='button'
            variant='secondary'
            className='w-full sm:w-auto'
            onClick={addMenu}
            disabled={disabled}
          >
            {t('ui.settings.addNavMenu')}
          </AdminButton>
        </div>
      </div>
    </AdminPageSection>
  );
}
