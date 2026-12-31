import { AdminAlertBanner } from '@/components/admin/AdminAlertBanner';
import { AdminLoading } from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { ContentEditLocaleProvider } from '@/hooks/useContentEditLocale';
import { ArticleFormFields } from './ArticleFormFields';
import type { ArticleFormInitial } from './articleFormTypes';
import { useArticleFormState } from './useArticleFormState';

/** 記事の作成・編集フォーム */
export function ArticleForm({ initial }: { initial?: ArticleFormInitial }) {
  return (
    <ContentEditLocaleProvider>
      <ArticleFormInner initial={initial} />
    </ContentEditLocaleProvider>
  );
}

/** 編集言語 Provider 内の記事フォーム本体 */
function ArticleFormInner({ initial }: { initial?: ArticleFormInitial }) {
  const { t } = useAdminI18n();
  const form = useArticleFormState(initial);

  if (form.localeLoadError) {
    return <AdminAlertBanner tone='error' message={form.localeLoadError} />;
  }

  if (form.localeLoading) {
    return <AdminLoading label={t('ui.common.loading')} />;
  }

  return (
    <ArticleFormFields
      values={form.values}
      set={form.set}
      translatableMaps={form.translatableMaps}
      categories={form.categories}
      tags={form.tags}
      banner={form.banner}
      fieldErrors={form.fieldErrors}
      saving={form.saving}
      onSubmit={form.onSubmit}
      mode={form.mode}
      onModeChange={form.setMode}
    />
  );
}
