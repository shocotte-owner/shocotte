import { AdminAlertBanner } from '@/components/admin/AdminAlertBanner';
import {
  AdminEditPreviewToggle,
  type AdminFormMode,
} from '@/components/admin/AdminEditPreviewToggle';
import { AdminFormAlerts } from '@/components/admin/AdminFormAlerts';
import { SettingsSaveBar } from '@/components/admin/BasicSiteSettingFields';
import { SettingsSubNav } from '@/components/admin/SettingsSubNav';
import {
  AdminFieldError,
  AdminLoading,
  AdminPageSection,
} from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { formAlertBanner } from '@/lib/formAlertBanner';
import React from 'react';

/** 設定サブページ共通フレーム（サブナビ + 保存） */
export function SettingsFormFrame({
  loading,
  loadError,
  saving,
  saveError,
  fieldErrors = {},
  save,
  mode = 'edit',
  onModeChange,
  showSubNav = true,
  children,
}: {
  loading: boolean;
  loadError: string | null;
  saving: boolean;
  saveError: string | null;
  fieldErrors?: Record<string, string>;
  save: (e: React.SubmitEvent) => void | Promise<void>;
  /** 編集／プレビュー切替（渡したときだけ表示） */
  mode?: AdminFormMode;
  onModeChange?: (mode: AdminFormMode) => void;
  /** サイト設定サブナビ（TOP など設定外画面では false） */
  showSubNav?: boolean;
  children: React.ReactNode;
}) {
  const { t } = useAdminI18n();

  if (loading) {
    return <AdminLoading label={t('ui.common.loading')} />;
  }

  if (loadError) {
    return (
      <AdminPageSection>
        <AdminAlertBanner tone='error' message={loadError} />
      </AdminPageSection>
    );
  }

  return (
    <form onSubmit={save} className='space-y-6' noValidate>
      {showSubNav ? <SettingsSubNav /> : null}
      {onModeChange !== undefined ? (
        <AdminEditPreviewToggle mode={mode} onModeChange={onModeChange} />
      ) : null}
      <AdminFormAlerts banner={formAlertBanner(saveError, fieldErrors)} />
      <AdminFieldError message={fieldErrors.settings} />

      {children}
      {mode === 'edit' ? <SettingsSaveBar saving={saving} /> : null}
    </form>
  );
}
