'use client';

import type { SettingRow } from '@/components/admin/BasicSiteSettingFields';
import {
  MEMBER_REGISTRATION_PRIVACY_HTML_KEY,
  MEMBER_REGISTRATION_TERMS_HTML_KEY,
} from '@/components/admin/MemberRegistrationLegalSettingFields';
import { MEMBER_MAINTENANCE_MESSAGE_KEY } from '@/components/admin/member-settings/memberSettingKeys';
import {
  buildMemberSettingsTranslatableMapsFromRows,
  memberRegistrationLegalBodyChanged,
  projectMemberRegistrationLegalHtmlFields,
  type MemberRegistrationLegalTextMaps,
  type MemberSettingsTranslatableMaps,
} from '@/lib/memberRegistrationLegalTranslatable';
import { useEffect, useState } from 'react';

/** 会員設定 translatable（規約 HTML・メンテナンスメッセージ）の状態と編集ハンドラ */
export function useMemberRegistrationLegalTranslatableState({
  rows,
  loading,
  contentRevision,
  primaryLocale,
  editLocale,
  i18nEnabled,
  clearErrors,
}: {
  rows: SettingRow[];
  loading: boolean;
  contentRevision: number;
  primaryLocale: string;
  editLocale: string;
  i18nEnabled: boolean;
  clearErrors: () => void;
}) {
  const [translatableMaps, setTranslatableMaps] =
    useState<MemberSettingsTranslatableMaps>({
      privacy: {},
      terms: {},
      maintenance: {},
    });
  const [baselineLegalMaps, setBaselineLegalMaps] =
    useState<MemberRegistrationLegalTextMaps>({
      privacy: {},
      terms: {},
    });
  const [fields, setFields] = useState({
    privacyHtml: '',
    termsHtml: '',
  });

  useEffect(() => {
    if (loading) {
      return;
    }

    const maps = buildMemberSettingsTranslatableMapsFromRows(
      rows,
      primaryLocale,
    );
    setTranslatableMaps(maps);
    setBaselineLegalMaps({
      privacy: maps.privacy,
      terms: maps.terms,
    });
  }, [loading, contentRevision, primaryLocale, rows]);

  useEffect(() => {
    const projected = projectMemberRegistrationLegalHtmlFields(
      translatableMaps,
      editLocale,
    );
    setFields(projected);
  }, [translatableMaps, editLocale]);

  /** プライバシー HTML（編集中 locale）を更新する */
  function handlePrivacyChange(value: string) {
    setTranslatableMaps((prev) => ({
      ...prev,
      privacy: { ...prev.privacy, [editLocale]: value },
    }));
    clearErrors();
  }

  /** 規約 HTML（編集中 locale）を更新する */
  function handleTermsChange(value: string) {
    setTranslatableMaps((prev) => ({
      ...prev,
      terms: { ...prev.terms, [editLocale]: value },
    }));
    clearErrors();
  }

  /** メンテナンスメッセージ（編集中 locale）を更新する */
  function handleMaintenanceChange(value: string) {
    setTranslatableMaps((prev) => ({
      ...prev,
      maintenance: { ...prev.maintenance, [editLocale]: value },
    }));
    clearErrors();
  }

  const legalBodyChanged = memberRegistrationLegalBodyChanged(
    translatableMaps,
    baselineLegalMaps,
    i18nEnabled,
    primaryLocale,
  );

  return {
    translatableMaps,
    privacyHtml: fields.privacyHtml,
    termsHtml: fields.termsHtml,
    maintenanceMessage: translatableMaps.maintenance[editLocale] ?? '',
    legalBodyChanged,
    handlePrivacyChange,
    handleTermsChange,
    handleMaintenanceChange,
  };
}

/** 規約 HTML キーか */
export function isMemberRegistrationLegalHtmlKey(key: string): boolean {
  return (
    key === MEMBER_REGISTRATION_PRIVACY_HTML_KEY ||
    key === MEMBER_REGISTRATION_TERMS_HTML_KEY
  );
}

/** メンテナンスメッセージキーか */
export function isMemberMaintenanceMessageKey(key: string): boolean {
  return key === MEMBER_MAINTENANCE_MESSAGE_KEY;
}
