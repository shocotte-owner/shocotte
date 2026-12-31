'use client';

import type { SettingRow } from '@/components/admin/BasicSiteSettingFields';
import type { TopSectionDraft } from '@/lib/topSections';
import { initTopSettingsTranslatableFromRows } from '@/lib/topSettingsFormInit';
import {
  applyTopSectionDraftChange,
  replaceTopSectionDrafts,
} from '@/lib/topSettingsSectionChange';
import {
  applyBodyHtmlMapsToSections,
  setTopMetaTranslatableValue,
  topMetaDisplayValue,
  type TopSectionBodyHtmlMaps,
} from '@/lib/topSettingsTranslatable';
import type { TranslatableFieldMaps } from '@/lib/types';
import { useEffect, useState } from 'react';

/** TOP 設定の translatable 状態とセクション編集ハンドラ */
export function useTopSettingsTranslatableState({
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
  const [translatableMaps, setTranslatableMaps] =
    useState<TranslatableFieldMaps>({});
  const [bodyHtmlMaps, setBodyHtmlMaps] = useState<TopSectionBodyHtmlMaps>({});
  const [sectionStructure, setSectionStructure] = useState<TopSectionDraft[]>(
    [],
  );
  const [sections, setSections] = useState<TopSectionDraft[]>([]);

  useEffect(() => {
    if (loading) {
      return;
    }

    const init = initTopSettingsTranslatableFromRows(rows, primaryLocale);
    setTranslatableMaps(init.translatableMaps);
    setBodyHtmlMaps(init.bodyHtmlMaps);
    setSectionStructure(init.sectionStructure);
  }, [loading, contentRevision, primaryLocale, rows]);

  useEffect(() => {
    setSections(
      applyBodyHtmlMapsToSections(sectionStructure, bodyHtmlMaps, editLocale),
    );
  }, [sectionStructure, bodyHtmlMaps, editLocale]);

  /** TOP meta title を更新 */
  function setMetaTitle(value: string) {
    setTranslatableMaps((prev) =>
      setTopMetaTranslatableValue(prev, 'topMetaTitle', editLocale, value),
    );
    clearErrors();
  }

  /** TOP meta description を更新 */
  function setMetaDescription(value: string) {
    setTranslatableMaps((prev) =>
      setTopMetaTranslatableValue(
        prev,
        'topMetaDescription',
        editLocale,
        value,
      ),
    );
    clearErrors();
  }

  /** セクション列を更新 */
  function handleSectionsChange(next: TopSectionDraft[]) {
    const replaced = replaceTopSectionDrafts(next, bodyHtmlMaps, primaryLocale);
    setSectionStructure(replaced.sectionStructure);
    setSections(replaced.sections);
    setBodyHtmlMaps(replaced.bodyHtmlMaps);
    clearErrors();
  }

  /** セクション 1 件を更新 */
  function handleSectionChange(index: number, section: TopSectionDraft) {
    const result = applyTopSectionDraftChange({
      sections,
      bodyHtmlMaps,
      index,
      section,
      editLocale,
    });

    if (result.kind === 'replace-all') {
      handleSectionsChange(result.sections);
      return;
    }

    setSectionStructure(result.sectionStructure);
    setSections(result.sections);
    setBodyHtmlMaps(result.bodyHtmlMaps);
    clearErrors();
  }

  return {
    translatableMaps,
    bodyHtmlMaps,
    sections,
    handleSectionsChange,
    handleSectionChange,
    metaTitle: topMetaDisplayValue(
      translatableMaps,
      'topMetaTitle',
      editLocale,
    ),
    metaDescription: topMetaDisplayValue(
      translatableMaps,
      'topMetaDescription',
      editLocale,
    ),
    setMetaTitle,
    setMetaDescription,
  };
}
