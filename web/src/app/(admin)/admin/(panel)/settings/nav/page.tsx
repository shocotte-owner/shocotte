'use client';

import { ContentEditLocaleSwitcher } from '@/components/admin/content-edit-locale/ContentEditLocaleSwitcher';
import { NavItemsSettingSection } from '@/components/admin/NavItemsSettingSection';
import { NavSettingsTranslatableSummary } from '@/components/admin/NavSettingsTranslatableSummary';
import { SettingsFormFrame } from '@/components/admin/SettingsFormFrame';
import { ContentEditLocaleProvider } from '@/hooks/useContentEditLocale';
import { useNavSettingsForm } from '@/hooks/useNavSettingsForm';

/** 公開ナビ設定 */
export default function AdminSettingsNavPage() {
  return (
    <ContentEditLocaleProvider>
      <AdminSettingsNavPageInner />
    </ContentEditLocaleProvider>
  );
}

/** 編集言語 Provider 内の公開ナビ設定フォーム */
function AdminSettingsNavPageInner() {
  const {
    drafts,
    items,
    handleItemsChange,
    loading,
    loadError,
    saving,
    saveError,
    fieldErrors,
    save,
  } = useNavSettingsForm();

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
        <NavSettingsTranslatableSummary drafts={drafts} />
      </div>

      <NavItemsSettingSection
        items={items}
        onItemsChange={handleItemsChange}
        disabled={saving}
        fieldErrors={fieldErrors}
      />
    </SettingsFormFrame>
  );
}
