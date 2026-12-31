import { useAdminI18n } from '@/hooks/useAdminI18n';
import { apiMutate } from '@/lib/browserClient';
import {
  buildEcMailPreviewDrafts,
  type EcMailSettings,
} from '@/modules/ec/ecMailKinds';
import { useState } from 'react';

/** 購入者メールのプレビュー取得・モーダル状態 */
export function useEcMailPreview(
  settings: EcMailSettings | null,
  editLocale: string,
) {
  const { t } = useAdminI18n();
  const [previewBusy, setPreviewBusy] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewHtml, setPreviewHtml] = useState<string | null>(null);
  const [previewTitle, setPreviewTitle] = useState('');

  /** 種別プレビューを開く */
  async function runPreview(apiKind: string, title: string): Promise<void> {
    if (settings === null) {
      return;
    }
    setPreviewError(null);
    setPreviewBusy(true);
    try {
      const result = await apiMutate<{ html: string }>(
        'POST',
        `/admin/ec/mail/preview/${apiKind}`,
        {
          previewLocale: editLocale,
          drafts: buildEcMailPreviewDrafts(settings, editLocale),
        },
      );
      if (!result?.html) {
        setPreviewError(t('ui.settings.mailPreviewFailed'));
        return;
      }
      setPreviewTitle(title);
      setPreviewHtml(result.html);
      setPreviewOpen(true);
    } catch {
      setPreviewError(t('ui.settings.mailPreviewFailed'));
    } finally {
      setPreviewBusy(false);
    }
  }

  /** プレビューを閉じる */
  function closePreview() {
    setPreviewOpen(false);
    setPreviewHtml(null);
  }

  return {
    previewBusy,
    previewError,
    previewOpen,
    previewHtml,
    previewTitle,
    runPreview,
    closePreview,
  };
}
