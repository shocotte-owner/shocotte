'use client';

import { usePublicI18n } from '@/hooks/usePublicI18n';
import { useState } from 'react';

/** 公開サイトの訪問者向け言語切替（表示は ISO コードのみ） */
export function PublicLanguageSwitcher() {
  const { locale, i18nEnabled, availableLocales, setLocale } = usePublicI18n();
  const [saving, setSaving] = useState(false);

  if (!i18nEnabled || availableLocales.length < 2) {
    return null;
  }

  const ariaLabel = availableLocales.map((opt) => opt.code).join(' / ');

  /** locale 変更 */
  async function handleChange(next: string) {
    if (next === locale || saving) {
      return;
    }
    setSaving(true);
    try {
      await setLocale(next);
    } finally {
      setSaving(false);
    }
  }

  return (
    <select
      data-testid='public-language-switcher'
      value={locale}
      disabled={saving}
      onChange={(e) => void handleChange(e.target.value)}
      aria-label={ariaLabel}
      className='rounded border border-border bg-background px-2 py-1 text-sm disabled:opacity-50'
    >
      {availableLocales.map((opt) => (
        <option key={opt.code} value={opt.code}>
          {opt.code}
        </option>
      ))}
    </select>
  );
}
