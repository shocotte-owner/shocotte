'use client';

import { ContentEditLocaleSwitcher } from '@/components/admin/content-edit-locale/ContentEditLocaleSwitcher';
import { MemberRegistrationLegalTranslatableSummary } from '@/components/admin/MemberRegistrationLegalTranslatableSummary';
import { MemberSettingSection } from '@/components/admin/MemberSettingSection';
import { SettingsFormFrame } from '@/components/admin/SettingsFormFrame';
import { AdminPageSection } from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { ContentEditLocaleProvider } from '@/hooks/useContentEditLocale';
import { useLocaleIndependentFieldsDisabled } from '@/hooks/useLocaleIndependentFieldsDisabled';
import { useMemberSettingsForm } from '@/hooks/useMemberSettingsForm';

/** 会員機能設定 */
export default function AdminSettingsMemberPage() {
  return (
    <ContentEditLocaleProvider>
      <AdminSettingsMemberPageInner />
    </ContentEditLocaleProvider>
  );
}

/** 編集言語 Provider 内の会員設定フォーム */
function AdminSettingsMemberPageInner() {
  const { t } = useAdminI18n();
  const form = useMemberSettingsForm();
  const independentDisabled = useLocaleIndependentFieldsDisabled(form.saving);

  return (
    <SettingsFormFrame
      loading={form.loading}
      loadError={form.loadError}
      saving={form.saving}
      saveError={form.saveError}
      fieldErrors={form.fieldErrors}
      save={form.save}
    >
      <AdminPageSection
        title={t('ui.pageMeta.settingsMember.title')}
        description={t('ui.pageMeta.settingsMember.description')}
      >
        <div className='mb-4 space-y-3'>
          <ContentEditLocaleSwitcher compact />
          <MemberRegistrationLegalTranslatableSummary
            translatableMaps={form.translatableMaps}
          />
        </div>

        <MemberSettingSection
          memberEnabled={form.memberEnabled}
          registrationEnabled={form.registrationEnabled}
          loginEnabled={form.loginEnabled}
          emailVerificationEnabled={form.emailVerificationEnabled}
          withdrawalEmailEnabled={form.withdrawalEmailEnabled}
          maintenanceEnabled={form.maintenanceEnabled}
          maintenanceMessage={form.maintenanceMessage}
          passwordMinLength={form.passwordMinLength}
          requireLetter={form.requireLetter}
          requireNumber={form.requireNumber}
          requireSymbol={form.requireSymbol}
          loginHistoryEnabled={form.loginHistoryEnabled}
          retentionLimited={form.retentionLimited}
          loginHistoryMaxEntries={form.loginHistoryMaxEntries}
          loginHistoryDisplayMax={form.loginHistoryDisplayMax}
          legalEnabled={form.legalEnabled}
          privacyHtml={form.privacyHtml}
          termsHtml={form.termsHtml}
          legalBodyChanged={form.legalBodyChanged}
          requestReconsent={form.requestReconsent}
          onChange={form.onChange}
          onMaintenanceChange={form.onMaintenanceChange}
          onPrivacyChange={form.onPrivacyChange}
          onTermsChange={form.onTermsChange}
          onRequestReconsentChange={form.onRequestReconsentChange}
          disabled={independentDisabled}
          contentDisabled={form.saving}
          fieldErrors={form.fieldErrors}
        />
      </AdminPageSection>
    </SettingsFormFrame>
  );
}
