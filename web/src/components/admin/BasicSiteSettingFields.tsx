import type { SettingRow } from '@/components/admin/SettingFieldControl';
import { SettingFieldControl } from '@/components/admin/SettingFieldControl';
import {
  AdminButton,
  AdminEmpty,
  AdminPageSection,
} from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import {
  isSiteLocaleIndependentSettingKey,
  isSitePublicCopyTranslatableKey,
} from '@/lib/sitePublicCopyTranslatable';
import type { ReactNode } from 'react';
import { match } from 'ts-pattern';

/** サイト名・説明など基本設定フィールド */
export function BasicSiteSettingFields({
  rows,
  onChange,
  disabled,
  independentDisabled,
  contentDisabled,
  localeToolbar,
  fieldErrors = {},
}: {
  rows: SettingRow[];
  onChange: (key: string, value: string) => void;
  disabled?: boolean;
  /** サイト名、パンくず、メンテナンスモード */
  independentDisabled?: boolean;
  /** サイト説明、公開メンテナンスメッセージ */
  contentDisabled?: boolean;
  /** 編集言語スイッチャーなど、セクション先頭に置く要素 */
  localeToolbar?: ReactNode;
  fieldErrors?: Record<string, string>;
}) {
  const { t } = useAdminI18n();

  /** 言語非依存の欄は主言語以外で disabled。言語別の欄は保存中だけ */
  function fieldDisabled(key: string): boolean | undefined {
    if (isSiteLocaleIndependentSettingKey(key)) {
      return independentDisabled ?? disabled;
    }
    if (isSitePublicCopyTranslatableKey(key)) {
      return contentDisabled ?? disabled;
    }

    return disabled;
  }

  /** 設定キーを表示用ラベルに変換する */
  function settingLabel(key: string): string {
    return match(key)
      .with('siteName', () => t('ui.settings.siteName'))
      .with('siteDescription', () => t('ui.settings.siteDescription'))
      .with('breadcrumbEnabled', () => t('ui.settings.breadcrumbEnabled'))
      .with('siteMaintenanceEnabled', () =>
        t('ui.settings.siteMaintenanceEnabled'),
      )
      .with('siteMaintenanceMessage', () =>
        t('ui.settings.siteMaintenanceMessage'),
      )
      .otherwise(() => key);
  }

  return (
    <AdminPageSection
      title={t('ui.settings.generalTitle')}
      description={t('ui.settings.generalDescription')}
    >
      {localeToolbar ? (
        <div className='mb-4 space-y-3'>{localeToolbar}</div>
      ) : null}
      <div className='space-y-4'>
        {rows.map((r) => (
          <SettingFieldControl
            key={r.key}
            row={r}
            label={settingLabel(r.key)}
            onChange={onChange}
            disabled={fieldDisabled(r.key)}
            fieldErrors={fieldErrors}
          />
        ))}
        {rows.length === 0 && (
          <AdminEmpty message={t('ui.settings.noOtherSettings')} />
        )}
      </div>
    </AdminPageSection>
  );
}

/** 設定フォームの保存ボタン */
export function SettingsSaveBar({ saving }: { saving: boolean }) {
  const { t } = useAdminI18n();

  return (
    <div className='flex justify-end'>
      <AdminButton
        type='submit'
        disabled={saving}
        data-testid='admin-settings-save'
      >
        {saving ? t('ui.common.saving') : t('ui.common.save')}
      </AdminButton>
    </div>
  );
}

export type { SettingRow };
