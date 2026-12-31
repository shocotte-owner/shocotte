import { useAdminI18n } from '@/hooks/useAdminI18n';

/** 登録済みテーマ一覧ヒント */
export function ThemeImportRegisteredThemesHint({
  loading,
  error,
  registeredList,
}: {
  loading: boolean;
  error: string | null;
  registeredList: string;
}) {
  const { t } = useAdminI18n();

  if (loading) {
    return (
      <p className='mt-1 text-xs text-slate-400'>
        {t('ui.settings.themeRegistered.loading')}
      </p>
    );
  }

  if (error) {
    return (
      <p className='mt-1 text-xs text-red-600' role='alert'>
        {error}
      </p>
    );
  }

  if (registeredList === '') {
    return null;
  }

  return (
    <p className='mt-2 text-xs text-slate-500'>
      {t('ui.settings.themeImport.registeredThemesHint', {
        list: registeredList,
      })}
    </p>
  );
}
