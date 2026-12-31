import { ConfirmDialog } from '@/components/ConfirmDialog';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import type { RegisteredTheme } from '@/lib/registeredThemesApi';
import { deleteRegisteredTheme } from '@/lib/registeredThemesApi';
import { useState } from 'react';

const DEFAULT_THEME_SLUG = 'default';

/**
 * 登録済みテーマ 1 件の削除ボタン（default は非表示）
 */
export function RegisteredThemeDeleteButton({
  theme,
  disabled,
  onDeleted,
}: {
  theme: RegisteredTheme;
  disabled?: boolean;
  onDeleted: (slug: string, activeThemeReset: boolean) => void;
}) {
  const { t } = useAdminI18n();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (theme.slug === DEFAULT_THEME_SLUG) {
    return null;
  }

  /**
   * 確認後に削除 API を呼び出す
   */
  const handleConfirm = async () => {
    setBusy(true);
    setError(null);

    try {
      const result = await deleteRegisteredTheme(theme.slug);
      setOpen(false);
      onDeleted(theme.slug, result.activeThemeReset);
    } catch {
      setError(t('ui.settings.themeDelete.failed'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button
        type='button'
        disabled={disabled || busy}
        onClick={() => {
          setError(null);
          setOpen(true);
        }}
        className='text-xs font-medium text-red-600 hover:text-red-700 disabled:opacity-50'
      >
        {t('ui.settings.themeDelete.button')}
      </button>
      {error ? (
        <p className='mt-1 text-xs text-red-600' role='alert'>
          {error}
        </p>
      ) : null}
      <ConfirmDialog
        open={open}
        title={t('ui.settings.themeDelete.confirmTitle')}
        message={t('ui.settings.themeDelete.confirmMessage', {
          name: theme.name,
        })}
        confirmLabel={t('ui.settings.themeDelete.button')}
        busy={busy}
        onConfirm={() => {
          void handleConfirm();
        }}
        onCancel={() => {
          if (!busy) {
            setOpen(false);
          }
        }}
      />
    </>
  );
}
