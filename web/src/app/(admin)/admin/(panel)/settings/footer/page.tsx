'use client';

import { ContentEditLocaleSwitcher } from '@/components/admin/content-edit-locale/ContentEditLocaleSwitcher';
import { FooterSettingsTranslatableSummary } from '@/components/admin/FooterSettingsTranslatableSummary';
import { SettingsFormFrame } from '@/components/admin/SettingsFormFrame';
import { SiteFooterSettingSection } from '@/components/admin/SiteFooterSettingSection';
import { ContentEditLocaleProvider } from '@/hooks/useContentEditLocale';
import { useFooterSettingsForm } from '@/hooks/useFooterSettingsForm';

/** 公開サイトフッター設定 */
export default function AdminSettingsFooterPage() {
  return (
    <ContentEditLocaleProvider>
      <AdminSettingsFooterPageInner />
    </ContentEditLocaleProvider>
  );
}

/** 編集言語 Provider 内のフッター設定フォーム */
function AdminSettingsFooterPageInner() {
  const {
    descriptionMap,
    copyrightMap,
    columnDrafts,
    descriptionHtml,
    copyrightHtml,
    columns,
    handleDescriptionChange,
    handleCopyrightChange,
    handleColumnsChange,
    loading,
    loadError,
    saving,
    saveError,
    fieldErrors,
    save,
  } = useFooterSettingsForm();

  return (
    <SettingsFormFrame
      loading={loading}
      loadError={loadError}
      saving={saving}
      saveError={saveError}
      fieldErrors={fieldErrors}
      save={save}
    >
      <div className='mb-4 space-y-3'>
        <ContentEditLocaleSwitcher compact />
        <FooterSettingsTranslatableSummary
          descriptionMap={descriptionMap}
          copyrightMap={copyrightMap}
          columnDrafts={columnDrafts}
        />
      </div>

      <SiteFooterSettingSection
        descriptionHtml={descriptionHtml}
        copyrightHtml={copyrightHtml}
        columns={columns}
        onDescriptionChange={handleDescriptionChange}
        onCopyrightChange={handleCopyrightChange}
        onColumnsChange={handleColumnsChange}
        disabled={saving}
        fieldErrors={fieldErrors}
      />
    </SettingsFormFrame>
  );
}
