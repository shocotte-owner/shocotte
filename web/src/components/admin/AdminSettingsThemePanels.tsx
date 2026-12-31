import { ThemeBuildSection } from '@/components/admin/ThemeBuildSection';
import { ThemeImportSection } from '@/components/admin/ThemeImportSection';
import { ThemeReflectBanner } from '@/components/admin/ThemeReflectBanner';
import { ThemeSettingSection } from '@/components/admin/ThemeSettingSection';
import { useThemeReflectStatus } from '@/hooks/useThemeReflectStatus';
import type { RegisteredTheme } from '@/lib/registeredThemesApi';
import { themeSelectionAfterDeletion } from '@/lib/resolveAdminThemeSelection';
import { useCallback } from 'react';

/** 公開テーマ設定パネルの入力 */
type AdminSettingsThemePanelsProps = {
  currentTheme: string;
  savedTheme: string;
  saving: boolean;
  loading: boolean;
  settingsReady: boolean;
  fieldErrors: Record<string, string>;
  registeredThemeList: RegisteredTheme[];
  registeredThemesLoading: boolean;
  registeredThemesError: string | null;
  onThemeChange: (value: string) => void;
  onSavedThemeReset: (slug: string) => void;
  refetchRegisteredThemes: (options?: { silent?: boolean }) => Promise<void>;
  reloadSettings: () => Promise<void>;
};

/**
 * 公開テーマ設定の本体（反映バナー・選択・取り込み）
 *
 * @param props テーマ設定・取り込み・反映の状態と操作
 */
export function AdminSettingsThemePanels({
  currentTheme,
  savedTheme,
  saving,
  loading,
  settingsReady,
  fieldErrors,
  registeredThemeList,
  registeredThemesLoading,
  registeredThemesError,
  onThemeChange,
  onSavedThemeReset,
  refetchRegisteredThemes,
  reloadSettings,
}: AdminSettingsThemePanelsProps) {
  const {
    status: reflectStatus,
    startPolling: startReflectPolling,
    isReflecting,
  } = useThemeReflectStatus(settingsReady);

  const handleThemeImportSuccess = useCallback(
    (slug: string) => {
      const trimmed = slug.trim();
      if (trimmed === '') {
        return;
      }

      onThemeChange(trimmed);
      void refetchRegisteredThemes({ silent: true });
      startReflectPolling();
    },
    [onThemeChange, refetchRegisteredThemes, startReflectPolling],
  );

  const handleThemeDeleted = useCallback(
    (slug: string, activeThemeReset: boolean) => {
      const next = themeSelectionAfterDeletion(
        slug,
        currentTheme,
        savedTheme,
        activeThemeReset,
      );
      if (next !== null) {
        onThemeChange(next.formSlug);
        onSavedThemeReset(next.savedSlug);
      }

      void refetchRegisteredThemes({ silent: true });
      void reloadSettings();
      startReflectPolling();
    },
    [
      currentTheme,
      onSavedThemeReset,
      onThemeChange,
      refetchRegisteredThemes,
      reloadSettings,
      savedTheme,
      startReflectPolling,
    ],
  );

  const reflectBusy = saving || loading || isReflecting;

  return (
    <div className='space-y-6'>
      <ThemeReflectBanner status={reflectStatus} />
      <ThemeSettingSection
        value={currentTheme}
        savedValue={savedTheme}
        onChange={onThemeChange}
        disabled={reflectBusy}
        fieldErrors={fieldErrors}
        themes={registeredThemeList}
        loading={registeredThemesLoading}
        error={registeredThemesError}
        onThemeDeleted={handleThemeDeleted}
      />
      <ThemeBuildSection
        disabled={reflectBusy}
        reflecting={isReflecting}
        onReflectStarted={() => {
          startReflectPolling();
        }}
      />
      <ThemeImportSection
        disabled={reflectBusy}
        visible={settingsReady}
        themes={registeredThemeList}
        loading={registeredThemesLoading}
        error={registeredThemesError}
        onImportSuccess={handleThemeImportSuccess}
      />
    </div>
  );
}
