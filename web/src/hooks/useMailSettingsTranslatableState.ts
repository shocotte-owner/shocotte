'use client';

import type { SettingRow } from '@/components/admin/BasicSiteSettingFields';
import type { MailFields } from '@/components/admin/mail-settings/mailDrafts';
import { MAIL_ACCENT_COLOR_KEY } from '@/components/admin/mailSettingKeys';
import { settingRowValue } from '@/lib/adminSettingsKeys';
import {
  buildMailTextMapsFromRows,
  type MailTextFieldMaps,
  projectMailFields,
} from '@/lib/mailSettingsTranslatable';
import { useEffect, useState } from 'react';

/** メール設定の translatable 状態と編集ハンドラ */
export function useMailSettingsTranslatableState({
  rows,
  loading,
  contentRevision,
  primaryLocale,
  editLocale,
  clearErrors,
}: {
  rows: SettingRow[];
  loading: boolean;
  contentRevision: number;
  primaryLocale: string;
  editLocale: string;
  clearErrors: () => void;
}) {
  const [fieldMaps, setFieldMaps] = useState<MailTextFieldMaps>({});
  const [fields, setFields] = useState<MailFields>(() =>
    projectMailFields({}, '#0f766e', editLocale),
  );

  useEffect(() => {
    if (loading) {
      return;
    }

    setFieldMaps(buildMailTextMapsFromRows(rows, primaryLocale));
  }, [loading, contentRevision, primaryLocale, rows]);

  useEffect(() => {
    const accentColor = settingRowValue(rows, MAIL_ACCENT_COLOR_KEY, '#0f766e');
    setFields(projectMailFields(fieldMaps, accentColor, editLocale));
  }, [fieldMaps, editLocale, rows]);

  /** 文面フィールド（編集中 locale）を更新する */
  function handleFieldChange(key: string, value: string) {
    setFieldMaps((prev) => ({
      ...prev,
      [key]: { ...(prev[key] ?? {}), [editLocale]: value },
    }));
    clearErrors();
  }

  return {
    fieldMaps,
    fields,
    handleFieldChange,
  };
}
