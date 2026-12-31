'use client';

import { ConfirmDialog } from '@/components/ConfirmDialog';
import { NotFoundPagePreview } from '@/components/admin/NotFoundPagePreview';
import {
  NotFoundPageClearAction,
  NotFoundPageSettingFields,
} from '@/components/admin/NotFoundPageSettingFields';
import { NotFoundPageTranslatableSummary } from '@/components/admin/NotFoundPageTranslatableSummary';
import { SettingsFormFrame } from '@/components/admin/SettingsFormFrame';
import { ContentEditLocaleSwitcher } from '@/components/admin/content-edit-locale/ContentEditLocaleSwitcher';
import { AdminPageSection } from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { ContentEditLocaleProvider } from '@/hooks/useContentEditLocale';
import { useNotFoundPageSettingsForm } from '@/hooks/useNotFoundPageSettingsForm';

/** 404 ページ設定 */
export default function AdminSettingsNotFoundPage() {
  return (
    <ContentEditLocaleProvider>
      <AdminSettingsNotFoundPageInner />
    </ContentEditLocaleProvider>
  );
}

/** 編集言語 Provider 内の 404 ページ設定フォーム */
function AdminSettingsNotFoundPageInner() {
  const { t } = useAdminI18n();
  const form = useNotFoundPageSettingsForm();

  return (
    <>
      <SettingsFormFrame
        loading={form.loading}
        loadError={form.loadError}
        saving={form.saving}
        saveError={form.saveError}
        fieldErrors={form.fieldErrors}
        save={form.save}
        mode={form.mode}
        onModeChange={form.setMode}
      >
        <AdminPageSection
          description={
            form.mode === 'edit'
              ? t('ui.settings.notFoundPageDescription')
              : undefined
          }
        >
          {form.mode === 'preview' ? (
            <NotFoundPagePreview
              registered={form.registered}
              title={form.title}
              body={form.body}
            />
          ) : (
            <>
              <div className='mb-4 space-y-3'>
                <ContentEditLocaleSwitcher compact />
                <NotFoundPageTranslatableSummary maps={form.translatableMaps} />
                <p className='text-sm text-slate-600'>
                  {form.registered
                    ? t('ui.settings.notFoundPageRegistered')
                    : t('ui.settings.notFoundPageUnregistered')}
                </p>
              </div>

              <NotFoundPageSettingFields
                title={form.title}
                body={form.body}
                titlePlaceholder={form.titlePlaceholder}
                bodyPlaceholder={form.bodyPlaceholder}
                onTitleChange={form.setTitle}
                onBodyChange={form.setBody}
                disabled={form.saving || form.clearing}
                fieldErrors={form.fieldErrors}
              />

              <NotFoundPageClearAction
                registered={form.registered}
                disabled={form.saving || form.clearing}
                onRequestClear={() => form.setClearConfirmOpen(true)}
              />
            </>
          )}
        </AdminPageSection>
      </SettingsFormFrame>

      <ConfirmDialog
        open={form.clearConfirmOpen}
        title={t('ui.settings.notFoundPageClearConfirmTitle')}
        message={t('ui.settings.notFoundPageClearConfirmMessage')}
        confirmLabel={t('ui.settings.notFoundPageClear')}
        cancelLabel={t('ui.common.cancel')}
        busyLabel={t('ui.common.loading')}
        tone='danger'
        busy={form.clearing}
        onConfirm={() => void form.clearRegistration()}
        onCancel={() => form.setClearConfirmOpen(false)}
      />
    </>
  );
}
