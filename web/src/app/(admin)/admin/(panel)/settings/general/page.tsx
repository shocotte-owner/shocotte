'use client';

import { useAdminAuthUser } from '@/components/admin/AdminAuthUserProvider';
import { AdminLoginSettingsConfirmPanel } from '@/components/admin/AdminLoginSettingsConfirmPanel';
import { AdminLoginSettingsSection } from '@/components/admin/AdminLoginSettingsSection';
import { BasicSiteSettingFields } from '@/components/admin/BasicSiteSettingFields';
import { ContentEditLocaleSwitcher } from '@/components/admin/content-edit-locale/ContentEditLocaleSwitcher';
import { SettingsFormFrame } from '@/components/admin/SettingsFormFrame';
import { SitePublicCopyTranslatableSummary } from '@/components/admin/SitePublicCopyTranslatableSummary';
import { ContentEditLocaleProvider } from '@/hooks/useContentEditLocale';
import { useGeneralSettingsForm } from '@/hooks/useGeneralSettingsForm';
import { useLocaleIndependentFieldsDisabled } from '@/hooks/useLocaleIndependentFieldsDisabled';

/** サイト基本情報設定 */
export default function AdminSettingsGeneralPage() {
  return (
    <ContentEditLocaleProvider>
      <AdminSettingsGeneralPageInner />
    </ContentEditLocaleProvider>
  );
}

/** 編集言語 Provider 内のサイト情報フォーム */
function AdminSettingsGeneralPageInner() {
  const form = useGeneralSettingsForm();
  const canConfigureLogin = useAdminAuthUser().isSuperuser === true;
  const confirming = form.loginConfirm.request !== null;
  const independentDisabled = useLocaleIndependentFieldsDisabled(
    form.saving || confirming,
  );

  return (
    <SettingsFormFrame
      loading={form.loading}
      loadError={form.loadError}
      saving={form.saving || confirming}
      saveError={form.saveError}
      fieldErrors={form.fieldErrors}
      save={form.save}
    >
      <BasicSiteSettingFields
        rows={form.rows}
        onChange={form.set}
        independentDisabled={independentDisabled}
        contentDisabled={form.saving}
        fieldErrors={form.fieldErrors}
        localeToolbar={
          <>
            <ContentEditLocaleSwitcher compact />
            <SitePublicCopyTranslatableSummary maps={form.translatableMaps} />
          </>
        }
      />
      {canConfigureLogin && (
        <>
          <AdminLoginSettingsSection
            rows={form.loginRows}
            onChange={form.set}
            disabled={independentDisabled}
            fieldErrors={form.fieldErrors}
          />
          <AdminLoginSettingsConfirmPanel
            request={form.loginConfirm.request}
            onFinished={form.loginConfirm.finish}
          />
        </>
      )}
    </SettingsFormFrame>
  );
}
