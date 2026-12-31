'use client';

import { ContentEditLocaleSwitcher } from '@/components/admin/content-edit-locale/ContentEditLocaleSwitcher';
import { SettingsFormFrame } from '@/components/admin/SettingsFormFrame';
import {
  TOP_PAGE_DISPLAY_KEY,
  TOP_PAGE_SLUG_KEY,
  TopPageDisplaySettingSection,
} from '@/components/admin/TopPageDisplaySettingSection';
import { TopPagePreview } from '@/components/admin/TopPagePreview';
import { TopSectionsSettingSection } from '@/components/admin/TopSectionsSettingSection';
import { TopSeoSettingSection } from '@/components/admin/TopSeoSettingSection';
import { TopSettingsTranslatableSummary } from '@/components/admin/TopSettingsTranslatableSummary';
import { ContentEditLocaleProvider } from '@/hooks/useContentEditLocale';
import { usePublishedPageOptions } from '@/hooks/usePublishedPageOptions';
import { useTopSettingsForm } from '@/hooks/useTopSettingsForm';
import { settingRowValue } from '@/lib/adminSettingsKeys';

/** TOP ページ編集 */
export default function AdminTopPage() {
  return (
    <ContentEditLocaleProvider>
      <AdminTopPageInner />
    </ContentEditLocaleProvider>
  );
}

/** 編集言語 Provider 内の TOP フォーム */
function AdminTopPageInner() {
  const {
    rows,
    loading,
    loadError,
    saving,
    saveError,
    fieldErrors,
    set,
    save,
    mode,
    setMode,
    translatableMaps,
    sections,
    handleSectionsChange,
    handleSectionChange,
    metaTitle,
    metaDescription,
    setMetaTitle,
    setMetaDescription,
  } = useTopSettingsForm();
  const publishedPages = usePublishedPageOptions();
  const display = settingRowValue(rows, TOP_PAGE_DISPLAY_KEY, 'sections');
  const pageMode = display === 'page' ? 'page' : 'sections';
  const pageSlug = settingRowValue(rows, TOP_PAGE_SLUG_KEY, '');

  return (
    <SettingsFormFrame
      loading={loading}
      loadError={loadError}
      saving={saving}
      saveError={saveError}
      fieldErrors={fieldErrors}
      save={save}
      showSubNav={false}
      mode={mode}
      onModeChange={setMode}
    >
      {mode === 'preview' ? (
        <TopPagePreview
          values={{
            display: pageMode,
            pageSlug,
            sections,
            metaTitle,
            metaDescription,
          }}
        />
      ) : (
        <>
          <div className='mb-4 space-y-3'>
            <ContentEditLocaleSwitcher compact />
            <TopSettingsTranslatableSummary maps={translatableMaps} />
          </div>

          <TopPageDisplaySettingSection
            publishedPages={publishedPages}
            display={display}
            slug={pageSlug}
            onDisplayChange={(value) => set(TOP_PAGE_DISPLAY_KEY, value)}
            onSlugChange={(value) => set(TOP_PAGE_SLUG_KEY, value)}
            disabled={saving}
            fieldErrors={fieldErrors}
          />
          {display === 'page' ? null : (
            <TopSectionsSettingSection
              sections={sections}
              onSectionsChange={handleSectionsChange}
              onSectionChange={handleSectionChange}
              disabled={saving}
              fieldErrors={fieldErrors}
            />
          )}
          <TopSeoSettingSection
            publishedPages={publishedPages}
            mode={pageMode}
            pageSlug={pageSlug}
            metaTitle={metaTitle}
            metaDescription={metaDescription}
            onMetaTitleChange={setMetaTitle}
            onMetaDescriptionChange={setMetaDescription}
            disabled={saving}
            fieldErrors={fieldErrors}
          />
        </>
      )}
    </SettingsFormFrame>
  );
}
