import {
  AdminFieldError,
  AdminLabel,
  AdminPageSection,
  AdminSelect,
} from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import type { PublishedPageOption } from '@/lib/adminPublishedPages';
import { settingFieldError } from '@/lib/validationErrors';
import { match } from 'ts-pattern';

/** TOP 表示モードの設定キー */
export const TOP_PAGE_DISPLAY_KEY = 'topPageDisplay';

/** TOP 固定ページ slug の設定キー */
export const TOP_PAGE_SLUG_KEY = 'topPageSlug';

/**
 * TOP をセクション列にするか、固定ページ全体にするか
 */
export function TopPageDisplaySettingSection({
  publishedPages,
  display,
  slug,
  onDisplayChange,
  onSlugChange,
  disabled,
  fieldErrors = {},
}: {
  publishedPages: PublishedPageOption[];
  display: string;
  slug: string;
  onDisplayChange: (value: string) => void;
  onSlugChange: (value: string) => void;
  disabled?: boolean;
  fieldErrors?: Record<string, string>;
}) {
  const { t } = useAdminI18n();
  const mode = display === 'page' ? 'page' : 'sections';

  return (
    <AdminPageSection
      title={t('ui.settings.topPageDisplayTitle')}
      description={t('ui.settings.topPageDisplayDescription')}
    >
      <AdminFieldError
        message={settingFieldError(fieldErrors, TOP_PAGE_DISPLAY_KEY)}
      />
      <div>
        <AdminLabel htmlFor='top-page-display'>
          {t('ui.settings.topPageDisplayTitle')}
        </AdminLabel>
        <AdminSelect
          id='top-page-display'
          value={mode}
          onChange={(event) => onDisplayChange(event.target.value)}
          disabled={disabled}
          className='mt-2'
          error={settingFieldError(fieldErrors, TOP_PAGE_DISPLAY_KEY)}
        >
          <option value='sections'>
            {t('ui.settings.topPageDisplaySections')}
          </option>
          <option value='page'>{t('ui.settings.topPageDisplayPage')}</option>
        </AdminSelect>
      </div>
      {match(mode)
        .with('page', () => (
          <div className='mt-4'>
            <AdminLabel htmlFor='top-page-slug'>
              {t('ui.settings.topPageSlug')}
            </AdminLabel>
            <AdminSelect
              id='top-page-slug'
              value={slug}
              onChange={(event) => onSlugChange(event.target.value)}
              disabled={disabled}
              className='mt-2'
              error={settingFieldError(fieldErrors, TOP_PAGE_SLUG_KEY)}
            >
              <option value=''>{t('ui.settings.topPageSlugEmpty')}</option>
              {publishedPages.map((page) => (
                <option key={page.slug} value={page.slug}>
                  {page.title}
                </option>
              ))}
            </AdminSelect>
            <AdminFieldError
              message={settingFieldError(fieldErrors, TOP_PAGE_SLUG_KEY)}
            />
          </div>
        ))
        .with('sections', () => null)
        .exhaustive()}
    </AdminPageSection>
  );
}
