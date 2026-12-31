import { AdminRichHtmlSettingField } from '@/components/admin/AdminRichHtmlSettingField';
import { NAV_HREF_SUGGESTIONS_LIST_ID } from '@/components/admin/nav-settings/navHrefSuggestions';
import { NavLinkFields } from '@/components/admin/nav-settings/NavLinkFields';
import { useNavHrefSuggestions } from '@/components/admin/nav-settings/useNavHrefSuggestions';
import {
  SITE_FOOTER_COPYRIGHT_HTML_KEY,
  SITE_FOOTER_DESCRIPTION_HTML_KEY,
  SITE_FOOTER_LINK_COLUMNS_KEY,
} from '@/components/admin/SiteFooterSettingKeys';
import {
  AdminButton,
  AdminFieldError,
  AdminIconActionButton,
  AdminInput,
  AdminLabel,
  AdminPageSection,
} from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import type {
  SiteFooterLink,
  SiteFooterLinkColumn,
} from '@/lib/siteFooterLinkColumns';
import { settingFieldError } from '@/lib/validationErrors';

/** フッター列内のリンク 1 行 */
function FooterLinkRow({
  link,
  onChange,
  onRemove,
  disabled,
  hrefListId,
}: {
  link: SiteFooterLink;
  onChange: (link: SiteFooterLink) => void;
  onRemove: () => void;
  disabled?: boolean;
  hrefListId?: string;
}) {
  return (
    <div className='grid gap-3 rounded border border-slate-200 bg-white p-3 md:grid-cols-[1fr_1fr_auto] md:items-end'>
      <NavLinkFields
        label={link.label}
        href={link.href}
        onLabelChange={(label) => onChange({ ...link, label })}
        onHrefChange={(href) => onChange({ ...link, href })}
        disabled={disabled}
        hrefListId={hrefListId}
      />
      <AdminIconActionButton
        action='delete'
        onClick={onRemove}
        disabled={disabled}
      />
    </div>
  );
}

/** フッターリンク列 1 組 */
function FooterLinkColumnRow({
  column,
  columnIndex,
  onChange,
  onRemove,
  disabled,
  hrefListId,
}: {
  column: SiteFooterLinkColumn;
  columnIndex: number;
  onChange: (column: SiteFooterLinkColumn) => void;
  onRemove: () => void;
  disabled?: boolean;
  hrefListId?: string;
}) {
  const { t } = useAdminI18n();

  /** 列内リンクを更新 */
  function replaceLink(index: number, link: SiteFooterLink) {
    onChange({
      ...column,
      links: column.links.map((current, i) => (i === index ? link : current)),
    });
  }

  /** 列内リンクを削除 */
  function removeLink(index: number) {
    const next = column.links.filter((_, i) => i !== index);
    onChange({
      ...column,
      links: next.length > 0 ? next : [{ label: '', href: '/' }],
    });
  }

  return (
    <div className='space-y-3 rounded border border-slate-300 bg-slate-50 p-3'>
      <div>
        <AdminLabel htmlFor={`footer-column-title-${columnIndex}`}>
          {t('ui.settings.siteFooterColumnTitle')}
        </AdminLabel>
        <AdminInput
          id={`footer-column-title-${columnIndex}`}
          value={column.title}
          onChange={(e) => onChange({ ...column, title: e.target.value })}
          disabled={disabled}
          className='mt-1'
        />
      </div>
      <div className='space-y-2'>
        {column.links.map((link, index) => (
          <FooterLinkRow
            key={index}
            link={link}
            onChange={(next) => replaceLink(index, next)}
            onRemove={() => removeLink(index)}
            disabled={disabled}
            hrefListId={hrefListId}
          />
        ))}
      </div>
      <AdminButton
        type='button'
        variant='secondary'
        className='w-full sm:w-auto'
        onClick={() =>
          onChange({
            ...column,
            links: [...column.links, { label: '', href: '/' }],
          })
        }
        disabled={disabled}
      >
        {t('ui.common.addLink')}
      </AdminButton>
      <AdminButton
        type='button'
        variant='danger'
        className='w-full sm:w-auto'
        onClick={onRemove}
        disabled={disabled}
      >
        {t('ui.settings.siteFooterRemoveColumn')}
      </AdminButton>
    </div>
  );
}

/** 公開サイトフッター設定欄（編集中 locale の文言を表示） */
export function SiteFooterSettingSection({
  descriptionHtml,
  copyrightHtml,
  columns,
  onDescriptionChange,
  onCopyrightChange,
  onColumnsChange,
  disabled,
  fieldErrors = {},
}: {
  descriptionHtml: string;
  copyrightHtml: string;
  columns: SiteFooterLinkColumn[];
  onDescriptionChange: (value: string) => void;
  onCopyrightChange: (value: string) => void;
  onColumnsChange: (columns: SiteFooterLinkColumn[]) => void;
  disabled?: boolean;
  fieldErrors?: Record<string, string>;
}) {
  const { t } = useAdminI18n();
  const suggestions = useNavHrefSuggestions();

  return (
    <div className='space-y-6'>
      <AdminRichHtmlSettingField
        id='site-footer-description-html'
        label={t('ui.settings.siteFooterDescriptionHtml')}
        hint={t('ui.settings.siteFooterDescriptionHtmlHint')}
        value={descriptionHtml}
        onChange={onDescriptionChange}
        disabled={disabled}
        error={settingFieldError(fieldErrors, SITE_FOOTER_DESCRIPTION_HTML_KEY)}
      />
      <AdminRichHtmlSettingField
        id='site-footer-copyright-html'
        label={t('ui.settings.siteFooterCopyrightHtml')}
        hint={t('ui.settings.siteFooterCopyrightHtmlHint')}
        value={copyrightHtml}
        onChange={onCopyrightChange}
        disabled={disabled}
        error={settingFieldError(fieldErrors, SITE_FOOTER_COPYRIGHT_HTML_KEY)}
      />
      <AdminPageSection
        title={t('ui.settings.siteFooterLinkColumns')}
        description={t('ui.settings.siteFooterLinkColumnsSectionDescription')}
      >
        <AdminFieldError
          message={settingFieldError(fieldErrors, SITE_FOOTER_LINK_COLUMNS_KEY)}
        />
        <datalist id={NAV_HREF_SUGGESTIONS_LIST_ID}>
          {suggestions.map((item) => (
            <option key={item.href} value={item.href} label={item.label} />
          ))}
        </datalist>
        <div className='space-y-3'>
          {columns.map((column, index) => (
            <FooterLinkColumnRow
              key={index}
              column={column}
              columnIndex={index}
              onChange={(next) =>
                onColumnsChange(
                  columns.map((current, i) => (i === index ? next : current)),
                )
              }
              onRemove={() =>
                onColumnsChange(columns.filter((_, i) => i !== index))
              }
              disabled={disabled}
              hrefListId={NAV_HREF_SUGGESTIONS_LIST_ID}
            />
          ))}
          <AdminButton
            type='button'
            variant='secondary'
            className='w-full sm:w-auto'
            onClick={() =>
              onColumnsChange([
                ...columns,
                {
                  title: '',
                  links: [{ label: '', href: '/' }],
                },
              ])
            }
            disabled={disabled}
          >
            {t('ui.settings.siteFooterAddColumn')}
          </AdminButton>
        </div>
      </AdminPageSection>
    </div>
  );
}
