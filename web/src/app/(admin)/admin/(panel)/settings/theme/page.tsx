'use client';

import { AdminSettingsThemePanels } from '@/components/admin/AdminSettingsThemePanels';
import { SettingsFormFrame } from '@/components/admin/SettingsFormFrame';
import { ACTIVE_THEME_KEY } from '@/components/admin/ThemeSettingSection';
import { AdminPageSection } from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { useAdminSettings } from '@/hooks/useAdminSettings';
import { useRegisteredThemes } from '@/hooks/useRegisteredThemes';
import { settingRowValue } from '@/lib/adminSettingsKeys';
import { useEffect, useState } from 'react';

/** 公開テーマ設定 */
export default function AdminSettingsThemePage() {
  const { t } = useAdminI18n();
  const {
    rows,
    loading,
    loadError,
    saving,
    saveError,
    fieldErrors,
    set,
    save,
    contentRevision,
    reload,
  } = useAdminSettings({
    saveKeys: new Set([ACTIVE_THEME_KEY]),
  });
  const [savedTheme, setSavedTheme] = useState('');
  const settingsReady = !loading && !loadError;
  const {
    themes: registeredThemeList,
    loading: registeredThemesLoading,
    error: registeredThemesError,
    refetch: refetchRegisteredThemes,
  } = useRegisteredThemes(settingsReady);

  useEffect(() => {
    if (loading) {
      return;
    }

    setSavedTheme(settingRowValue(rows, ACTIVE_THEME_KEY));
  }, [loading, contentRevision]); // eslint-disable-line react-hooks/exhaustive-deps -- sync on load/save

  const currentTheme = settingRowValue(rows, ACTIVE_THEME_KEY);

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
        title={t('ui.pageMeta.settingsTheme.pageTitle')}
        description={t('ui.pageMeta.settingsTheme.pageDescription')}
      >
        <AdminSettingsThemePanels
          currentTheme={currentTheme}
          savedTheme={savedTheme}
          saving={saving}
          loading={loading}
          settingsReady={settingsReady}
          fieldErrors={fieldErrors}
          registeredThemeList={registeredThemeList}
          registeredThemesLoading={registeredThemesLoading}
          registeredThemesError={registeredThemesError}
          onThemeChange={(value) => set(ACTIVE_THEME_KEY, value)}
          onSavedThemeReset={setSavedTheme}
          refetchRegisteredThemes={refetchRegisteredThemes}
          reloadSettings={reload}
        />
      </AdminPageSection>
    </SettingsFormFrame>
  );
}
