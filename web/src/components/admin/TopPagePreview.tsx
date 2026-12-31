import { ThemePreviewFrame } from '@/components/admin/ThemePreviewFrame';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import type { TopPreviewFormValues } from '@/lib/themePreview/mapTopDraftToPreview';

/**
 * TOP ページのテーマプレビュー（未保存ドラフトを含む）
 *
 * @param values 編集中の TOP フォーム値
 */
export function TopPagePreview({ values }: { values: TopPreviewFormValues }) {
  const { t } = useAdminI18n();

  return (
    <div className='space-y-3'>
      <p className='text-sm text-slate-600'>{t('ui.preview.themeHint')}</p>
      <ThemePreviewFrame kind='top' values={values} />
    </div>
  );
}
