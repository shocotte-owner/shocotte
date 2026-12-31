'use client';

import type { SettingRow } from '@/components/admin/BasicSiteSettingFields';
import {
  SITE_FOOTER_COPYRIGHT_HTML_KEY,
  SITE_FOOTER_DESCRIPTION_HTML_KEY,
  SITE_FOOTER_LINK_COLUMNS_KEY,
} from '@/components/admin/SiteFooterSettingKeys';
import { settingRowValue } from '@/lib/adminSettingsKeys';
import {
  applyFooterLinkColumnsChange,
  type FooterColumnDraft,
  parseFooterHtmlMap,
  parseFooterLinkColumnsDraft,
  projectFooterLinkColumnsForEdit,
} from '@/lib/footerSettingsTranslatable';
import type { SiteFooterLinkColumn } from '@/lib/siteFooterLinkColumns';
import { useEffect, useState } from 'react';

/** フッター設定の translatable 状態と編集ハンドラ */
export function useFooterSettingsTranslatableState({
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
  const [descriptionMap, setDescriptionMap] = useState<Record<string, string>>(
    {},
  );
  const [copyrightMap, setCopyrightMap] = useState<Record<string, string>>({});
  const [columnDrafts, setColumnDrafts] = useState<FooterColumnDraft[]>([]);
  const [columns, setColumns] = useState<SiteFooterLinkColumn[]>([]);

  useEffect(() => {
    if (loading) {
      return;
    }

    setDescriptionMap(
      parseFooterHtmlMap(
        settingRowValue(rows, SITE_FOOTER_DESCRIPTION_HTML_KEY),
        primaryLocale,
      ),
    );
    setCopyrightMap(
      parseFooterHtmlMap(
        settingRowValue(rows, SITE_FOOTER_COPYRIGHT_HTML_KEY),
        primaryLocale,
      ),
    );
    setColumnDrafts(
      parseFooterLinkColumnsDraft(
        settingRowValue(rows, SITE_FOOTER_LINK_COLUMNS_KEY, '[]'),
        primaryLocale,
      ),
    );
  }, [loading, contentRevision, primaryLocale, rows]);

  useEffect(() => {
    setColumns(projectFooterLinkColumnsForEdit(columnDrafts, editLocale));
  }, [columnDrafts, editLocale]);

  /** 説明 HTML（編集中 locale）を更新する */
  function handleDescriptionChange(value: string) {
    setDescriptionMap((prev) => ({ ...prev, [editLocale]: value }));
    clearErrors();
  }

  /** コピーライト HTML（編集中 locale）を更新する */
  function handleCopyrightChange(value: string) {
    setCopyrightMap((prev) => ({ ...prev, [editLocale]: value }));
    clearErrors();
  }

  /** 表示用リンク列を更新する */
  function handleColumnsChange(next: SiteFooterLinkColumn[]) {
    setColumnDrafts((prev) =>
      applyFooterLinkColumnsChange(prev, next, editLocale),
    );
    clearErrors();
  }

  return {
    descriptionMap,
    copyrightMap,
    columnDrafts,
    descriptionHtml: descriptionMap[editLocale] ?? '',
    copyrightHtml: copyrightMap[editLocale] ?? '',
    columns,
    handleDescriptionChange,
    handleCopyrightChange,
    handleColumnsChange,
  };
}
