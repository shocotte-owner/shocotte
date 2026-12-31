import { AdminAlertBanner } from '@/components/admin/AdminAlertBanner';
import { AdminLoading } from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { ContentEditLocaleProvider } from '@/hooks/useContentEditLocale';
import { PageFormFields } from './PageFormFields';
import type { PageFormInitial } from './pageFormTypes';
import { usePageFormState } from './usePageFormState';

/** 固定ページの作成・編集フォーム */
export function PageForm({ initial }: { initial?: PageFormInitial }) {
  return (
    <ContentEditLocaleProvider>
      <PageFormInner initial={initial} />
    </ContentEditLocaleProvider>
  );
}

/** 編集言語 Provider 内の固定ページフォーム本体 */
function PageFormInner({ initial }: { initial?: PageFormInitial }) {
  const { t } = useAdminI18n();
  const form = usePageFormState(initial);

  if (form.localeLoadError) {
    return <AdminAlertBanner tone='error' message={form.localeLoadError} />;
  }

  if (form.localeLoading) {
    return <AdminLoading label={t('ui.common.loading')} />;
  }

  return (
    <PageFormFields
      values={form.values}
      set={form.set}
      translatableMaps={form.translatableMaps}
      formPartMaps={form.formPartMaps}
      handleFormPartMapsChange={form.handleFormPartMapsChange}
      handleFormPartsChange={form.handleFormPartsChange}
      handleFormPartChange={form.handleFormPartChange}
      categories={form.categories}
      tags={form.tags}
      banner={form.banner}
      fieldErrors={form.fieldErrors}
      clearFieldError={form.clearFieldError}
      saving={form.saving}
      onSubmit={form.onSubmit}
      mode={form.mode}
      onModeChange={form.setMode}
    />
  );
}
