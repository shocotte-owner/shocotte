'use client';

import { ContentEditLocaleSwitcher } from '@/components/admin/content-edit-locale/ContentEditLocaleSwitcher';
import { MailSettingSection } from '@/components/admin/MailSettingSection';
import { MailSettingsTranslatableSummary } from '@/components/admin/MailSettingsTranslatableSummary';
import { SettingsFormFrame } from '@/components/admin/SettingsFormFrame';
import { AdminPageSection } from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { ContentEditLocaleProvider } from '@/hooks/useContentEditLocale';
import { useMailSettingsForm } from '@/hooks/useMailSettingsForm';

/** トランザクションメール設定 */
export default function AdminSettingsMailPage() {
  return (
    <ContentEditLocaleProvider>
      <AdminSettingsMailPageInner />
    </ContentEditLocaleProvider>
  );
}

/** 編集言語 Provider 内のメール設定フォーム */
function AdminSettingsMailPageInner() {
  const { t } = useAdminI18n();
  const {
    fields,
    previewLocale,
    fieldMaps,
    loading,
    loadError,
    saving,
    saveError,
    fieldErrors,
    onChange,
    save,
  } = useMailSettingsForm();

  return (
    <SettingsFormFrame
      loading={loading}
      loadError={loadError}
      saving={saving}
      saveError={saveError}
      fieldErrors={fieldErrors}
      save={save}
    >
      <AdminPageSection
        title={t('ui.pageMeta.settingsMail.title')}
        description={t('ui.pageMeta.settingsMail.description')}
      >
        <div className='mb-4 space-y-3'>
          <ContentEditLocaleSwitcher compact />
          <MailSettingsTranslatableSummary fieldMaps={fieldMaps} />
        </div>

        <MailSettingSection
          accentColor={fields.accentColor}
          sharedFooterHtml={fields.sharedFooterHtml}
          passwordResetSubject={fields.passwordResetSubject}
          passwordResetIntroHtml={fields.passwordResetIntroHtml}
          passwordResetActionLabel={fields.passwordResetActionLabel}
          passwordResetFooterHtml={fields.passwordResetFooterHtml}
          formConfirmationSubject={fields.formConfirmationSubject}
          formConfirmationIntroHtml={fields.formConfirmationIntroHtml}
          formConfirmationFooterHtml={fields.formConfirmationFooterHtml}
          verifyEmailSubject={fields.verifyEmailSubject}
          verifyEmailIntroHtml={fields.verifyEmailIntroHtml}
          verifyEmailActionLabel={fields.verifyEmailActionLabel}
          verifyEmailFooterHtml={fields.verifyEmailFooterHtml}
          withdrawalSubject={fields.withdrawalSubject}
          withdrawalIntroHtml={fields.withdrawalIntroHtml}
          withdrawalFooterHtml={fields.withdrawalFooterHtml}
          previewLocale={previewLocale}
          onChange={onChange}
          disabled={saving}
          fieldErrors={fieldErrors}
        />
      </AdminPageSection>
    </SettingsFormFrame>
  );
}
