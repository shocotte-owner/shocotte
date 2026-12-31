import { AdminLink } from '@/components/admin/AdminLink';
import { AdminSeoFieldsPanel } from '@/components/admin/AdminSeoFieldsPanel';
import { AdminPageSection } from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import type { PublishedPageOption } from '@/lib/adminPublishedPages';
import { settingFieldError } from '@/lib/validationErrors';
import { match } from 'ts-pattern';

/** トップ専用 meta title の設定キー */
export const TOP_META_TITLE_KEY = 'topMetaTitle';

/** トップ専用 meta description の設定キー */
export const TOP_META_DESCRIPTION_KEY = 'topMetaDescription';

/**
 * トップページ設定の SEO 欄（セクション列のときは入力、固定ページのときは案内）
 */
export function TopSeoSettingSection({
  publishedPages,
  mode,
  pageSlug,
  metaTitle,
  metaDescription,
  onMetaTitleChange,
  onMetaDescriptionChange,
  disabled,
  fieldErrors = {},
}: {
  publishedPages: PublishedPageOption[];
  mode: 'sections' | 'page';
  pageSlug: string;
  metaTitle: string;
  metaDescription: string;
  onMetaTitleChange: (value: string) => void;
  onMetaDescriptionChange: (value: string) => void;
  disabled?: boolean;
  fieldErrors?: Record<string, string>;
}) {
  const { t } = useAdminI18n();

  const selectedPage = publishedPages.find(
    (page) => page.slug === pageSlug.trim(),
  );
  const seoFieldErrors = {
    metaTitle: settingFieldError(fieldErrors, TOP_META_TITLE_KEY) ?? '',
    metaDescription:
      settingFieldError(fieldErrors, TOP_META_DESCRIPTION_KEY) ?? '',
  };

  return match(mode)
    .with('sections', () => (
      <AdminPageSection
        title={t('ui.settings.topSeoTitle')}
        description={t('ui.settings.topSeoDescription')}
      >
        <AdminSeoFieldsPanel
          embedded
          metaTitle={metaTitle}
          metaDescription={metaDescription}
          onMetaTitleChange={onMetaTitleChange}
          onMetaDescriptionChange={onMetaDescriptionChange}
          fieldErrors={seoFieldErrors}
          idPrefix='top-seo'
          disabled={disabled}
        />
      </AdminPageSection>
    ))
    .with('page', () => (
      <AdminPageSection
        title={t('ui.settings.topSeoTitle')}
        description={t('ui.settings.topSeoPageModeDescription')}
      >
        {selectedPage ? (
          <AdminLink
            href={`/admin/pages/${selectedPage.id}`}
            className='text-sm text-blue-600 hover:underline'
          >
            {t('ui.settings.topSeoPageEditLink', { title: selectedPage.title })}
          </AdminLink>
        ) : null}
      </AdminPageSection>
    ))
    .exhaustive();
}
