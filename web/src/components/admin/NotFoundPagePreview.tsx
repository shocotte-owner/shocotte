import { ThemePreviewFrame } from '@/components/admin/ThemePreviewFrame';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { mapNotFoundDraftToPageForm } from '@/lib/themePreview/mapNotFoundDraftToPageForm';
import { shouldPreviewNotFoundDraftAsPage } from '@/lib/themePreview/shouldPreviewNotFoundDraftAsPage';

/**
 * 404 設定のテーマプレビュー。
 * 登録済み、または未登録でも編集中の入力があるときは staticPage。
 * 未登録かつ未入力のときだけ公開既定 404 相当
 */
export function NotFoundPagePreview({
  registered,
  title,
  body,
}: {
  registered: boolean;
  title: string;
  body: string;
}) {
  const { t } = useAdminI18n();
  const previewDraft = shouldPreviewNotFoundDraftAsPage(
    registered,
    title,
    body,
  );

  return (
    <div className='space-y-3'>
      <p className='text-sm text-slate-600'>{t('ui.preview.themeHint')}</p>
      {previewDraft ? (
        <ThemePreviewFrame
          kind='page'
          values={mapNotFoundDraftToPageForm(title, body)}
        />
      ) : (
        <ThemePreviewFrame kind='notFoundDefault' />
      )}
    </div>
  );
}
