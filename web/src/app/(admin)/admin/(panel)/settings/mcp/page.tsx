'use client';

import { McpSettingFields } from '@/components/admin/mcp-settings/McpSettingFields';
import {
  CONTENT_MCP_ALLOW_PUBLISH_KEY,
  MCP_SETTING_SAVE_KEYS,
} from '@/components/admin/mcp-settings/mcpSettingKeys';
import { SettingsFormFrame } from '@/components/admin/SettingsFormFrame';
import { AdminPageSection } from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { useAdminSettings } from '@/hooks/useAdminSettings';
import { settingRowValue } from '@/lib/adminSettingsKeys';

/** MCP 接続・公開許可のサイト設定 */
export default function AdminSettingsMcpPage() {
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
    saveKeys: MCP_SETTING_SAVE_KEYS,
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
        title={t('ui.pageMeta.settingsMcp.title')}
        description={t('ui.pageMeta.settingsMcp.description')}
      >
        <McpSettingFields
          allowPublish={settingRowValue(
            rows,
            CONTENT_MCP_ALLOW_PUBLISH_KEY,
            '0',
          )}
          onChange={set}
          disabled={saving}
          fieldErrors={fieldErrors}
        />
      </AdminPageSection>
    </SettingsFormFrame>
  );
}
