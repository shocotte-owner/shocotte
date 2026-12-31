import { AdminSelect } from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { useState } from 'react';

/** ユーザー毎の管理 UI 言語切替（select） */
export function AdminLocaleSwitcher({
  compact = false,
}: {
  compact?: boolean;
}) {
  const { locale, availableLocales, setLocale, t, loading } = useAdminI18n();
  const [saving, setSaving] = useState(false);

  if (!loading && availableLocales.length < 2) {
    return null;
  }

  const options =
    availableLocales.length >= 2
      ? availableLocales
      : [{ code: locale, label: locale }];

  /** locale 変更 */
  async function handleChange(next: string) {
    if (next === locale || saving || loading) {
      return;
    }
    setSaving(true);
    try {
      await setLocale(next);
    } finally {
      setSaving(false);
    }
  }

  const select = (
    <AdminSelect
      value={locale}
      disabled={loading || saving}
      onChange={(e) => void handleChange(e.target.value)}
      className={
        compact ? 'min-w-24 text-xs sm:min-w-32' : 'mt-1 w-full text-xs'
      }
      aria-label={t('ui.common.language')}
    >
      {options.map((opt) => (
        <option key={opt.code} value={opt.code}>
          {opt.label}
        </option>
      ))}
    </AdminSelect>
  );

  if (compact) {
    return (
      <div className='flex items-center gap-2'>
        <span className='hidden shrink-0 text-xs text-slate-500 sm:inline'>
          {t('ui.common.language')}
        </span>
        {select}
      </div>
    );
  }

  return (
    <div className='mt-3'>
      <span className='text-xs font-semibold text-slate-900'>
        {t('ui.common.language')}
      </span>
      {select}
    </div>
  );
}
