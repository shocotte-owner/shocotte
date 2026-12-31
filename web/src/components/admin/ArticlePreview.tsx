import type { ArticleFormValues } from '@/components/admin/ArticleForm';
import { ThemePreviewFrame } from '@/components/admin/ThemePreviewFrame';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import {
  translateAdminEnum,
  translateArticleVisibility,
} from '@/lib/adminI18nHelpers';

/** 記事フォーム値のテーマ経由プレビュー */
export function ArticlePreview({
  values,
  categoryLabel,
  tagLabel,
}: {
  values: ArticleFormValues;
  categoryLabel: string;
  tagLabel: string;
}) {
  const { t } = useAdminI18n();

  return (
    <div className='space-y-3'>
      <div className='flex flex-wrap gap-2 text-xs text-slate-500'>
        <span>{translateAdminEnum(t, 'status', values.status)}</span>
        <span>·</span>
        <span>{translateArticleVisibility(t, values.visibility)}</span>
      </div>
      <p className='text-sm text-slate-600'>{t('ui.preview.themeHint')}</p>
      <ThemePreviewFrame
        kind='article'
        values={values}
        categoryLabel={categoryLabel}
        tagLabel={tagLabel}
      />
    </div>
  );
}
