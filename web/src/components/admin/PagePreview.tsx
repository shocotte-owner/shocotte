import type { PageFormValues } from '@/components/admin/PageForm';
import { ThemePreviewFrame } from '@/components/admin/ThemePreviewFrame';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import {
  translateAdminEnum,
  translatePageVisibility,
} from '@/lib/adminI18nHelpers';

/** 固定ページフォーム値のテーマ経由プレビュー */
export function PagePreview({ values }: { values: PageFormValues }) {
  const { t } = useAdminI18n();

  return (
    <div className='space-y-3'>
      <div className='flex flex-wrap gap-2 text-xs text-slate-500'>
        <span>{translateAdminEnum(t, 'pageType', values.pageType)}</span>
        <span>·</span>
        <span>{translateAdminEnum(t, 'status', values.status)}</span>
        <span>·</span>
        <span>{translatePageVisibility(t, values.visibility)}</span>
      </div>
      <p className='text-sm text-slate-600'>{t('ui.preview.themeHint')}</p>
      <ThemePreviewFrame kind='page' values={values} />
    </div>
  );
}
