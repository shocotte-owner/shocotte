'use client';

import { PublicLocaleSettingFields } from '@/components/admin/public-locale-settings/PublicLocaleSettingFields';
import {
  PUBLIC_FALLBACK_LOCALE_KEY,
  PUBLIC_I18N_ENABLED_KEY,
  PUBLIC_LOCALES_KEY,
  PUBLIC_PRIMARY_LOCALE_KEY,
} from '@/components/admin/public-locale-settings/publicLocaleSettingKeys';
import { SettingsFormFrame } from '@/components/admin/SettingsFormFrame';
import { AdminPageSection } from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { useAdminSettings } from '@/hooks/useAdminSettings';
import { settingRowValue } from '@/lib/adminSettingsKeys';

const PUBLIC_LOCALE_SAVE_KEYS = new Set([
  PUBLIC_I18N_ENABLED_KEY,
  PUBLIC_LOCALES_KEY,
  PUBLIC_PRIMARY_LOCALE_KEY,
  PUBLIC_FALLBACK_LOCALE_KEY,
]);

/** 公開サイトの多言語設定 */
export default function AdminSettingsPublicLocalePage() {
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
  } = useAdminSettings({
    saveKeys: PUBLIC_LOCALE_SAVE_KEYS,
  });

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
        title={t('ui.pageMeta.settingsPublicLocale.title')}
        description={t('ui.pageMeta.settingsPublicLocale.description')}
      >
        <PublicLocaleSettingFields
          publicI18nEnabled={settingRowValue(
            rows,
            PUBLIC_I18N_ENABLED_KEY,
            '0',
          )}
          publicLocales={settingRowValue(rows, PUBLIC_LOCALES_KEY, 'ja,en')}
          publicPrimaryLocale={settingRowValue(
            rows,
            PUBLIC_PRIMARY_LOCALE_KEY,
            'ja',
          )}
          publicFallbackLocale={settingRowValue(
            rows,
            PUBLIC_FALLBACK_LOCALE_KEY,
            'ja',
          )}
          onChange={set}
          disabled={saving}
          fieldErrors={fieldErrors}
        />
      </AdminPageSection>
    </SettingsFormFrame>
  );
}
