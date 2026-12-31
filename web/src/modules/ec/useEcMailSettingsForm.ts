import { useAdminI18n } from '@/hooks/useAdminI18n';
import { getApiErrorState } from '@/hooks/useAdminList';
import { useContentEditLocale } from '@/hooks/useContentEditLocale';
import { storeAdminFlash } from '@/lib/adminFlash';
import { apiGet, apiMutate } from '@/lib/browserClient';
import { clearFormFieldError } from '@/lib/clearFormFieldError';
import {
  buildEcMailTextFieldMaps,
  normalizeEcMailSettings,
  type EcMailSettings,
  type EcMailWireKind,
} from '@/modules/ec/ecMailKinds';
import { useEcMailPreview } from '@/modules/ec/useEcMailPreview';
import { useCallback, useEffect, useState, type FormEvent } from 'react';

/** 購入者メール設定の load / draft / 保存 */
export function useEcMailSettingsForm() {
  const { t } = useAdminI18n();
  const { editLocale } = useContentEditLocale();
  const [settings, setSettings] = useState<EcMailSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const preview = useEcMailPreview(settings, editLocale);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      setSettings(
        normalizeEcMailSettings(
          await apiGet<EcMailSettings>('/admin/ec/mail-settings'),
        ),
      );
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : t('ui.errors.loadFailed'),
      );
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    void load();
  }, [load]);

  /** 種別の enabled を切り替える */
  function setKindEnabled(wire: EcMailWireKind, enabled: boolean) {
    setSettings((prev) =>
      prev === null ? prev : { ...prev, [wire]: { ...prev[wire], enabled } },
    );
    clearFormFieldError(setFieldErrors, setSaveError, wire);
  }

  /** 編集中 locale の文面フィールドを更新する */
  function setKindText(
    wire: EcMailWireKind,
    field: 'subject' | 'introHtml' | 'footerHtml',
    value: string,
  ) {
    setSettings((prev) => {
      if (prev === null) {
        return prev;
      }
      const kind = prev[wire];

      return {
        ...prev,
        [wire]: {
          ...kind,
          [field]: { ...kind[field], [editLocale]: value },
        },
      };
    });
    clearFormFieldError(setFieldErrors, setSaveError, `${wire}.${field}`);
  }

  /** 全種別を保存する */
  async function save(e: FormEvent) {
    e.preventDefault();
    if (settings === null) {
      return;
    }
    setSaving(true);
    setSaveError(null);
    setFieldErrors({});
    try {
      const next = await apiMutate<EcMailSettings>(
        'PUT',
        '/admin/ec/mail-settings',
        settings,
      );
      if (next === null) {
        setSaveError(t('ui.errors.processFailed'));
        return;
      }
      setSettings(normalizeEcMailSettings(next));
      storeAdminFlash(t('ui.ec.mailSettingsSaved'));
    } catch (err) {
      const state = getApiErrorState(err, t);
      setSaveError(state.banner);
      setFieldErrors(state.fieldErrors);
    } finally {
      setSaving(false);
    }
  }

  return {
    settings,
    loading,
    loadError,
    saving,
    saveError,
    fieldErrors,
    editLocale,
    fieldMaps: settings === null ? {} : buildEcMailTextFieldMaps(settings),
    ...preview,
    setKindEnabled,
    setKindText,
    save,
  };
}
