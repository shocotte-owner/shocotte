import { useAdminI18n } from '@/hooks/useAdminI18n';
import { apiMutate } from '@/lib/browserClient';
import { useState } from 'react';
import { match } from 'ts-pattern';

/** プレビュー対象メール種類 */
export type MailPreviewKind =
  'password-reset' | 'form-confirmation' | 'email-verification' | 'withdrawal';

/** プレビュー API のパス */
type MailPreviewPath =
  | '/admin/settings/mail/preview/password-reset'
  | '/admin/settings/mail/preview/form-confirmation'
  | '/admin/settings/mail/preview/email-verification'
  | '/admin/settings/mail/preview/withdrawal';

/** プレビュー HTML を API から取得 */
async function fetchMailPreviewHtml(
  path: MailPreviewPath,
  drafts: Record<string, string>,
  previewLocale: string,
  extra?: { formTitle?: string },
): Promise<string> {
  const result = await apiMutate<{ html: string }>('POST', path, {
    settings: drafts,
    previewLocale,
    ...extra,
  });
  if (!result?.html) {
    throw new Error('empty preview');
  }

  return result.html;
}

/** プレビュー取得・モーダル状態 */
export function useMailPreview(
  drafts: Record<string, string>,
  previewLocale: string,
) {
  const { t } = useAdminI18n();
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [previewBusy, setPreviewBusy] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewHtml, setPreviewHtml] = useState<string | null>(null);
  const [previewTitle, setPreviewTitle] = useState('');

  /** プレビュー実行 */
  async function runPreview(kind: MailPreviewKind): Promise<void> {
    setPreviewError(null);
    setPreviewBusy(true);
    try {
      const path = match(kind)
        .with(
          'password-reset',
          () => '/admin/settings/mail/preview/password-reset' as const,
        )
        .with(
          'form-confirmation',
          () => '/admin/settings/mail/preview/form-confirmation' as const,
        )
        .with(
          'email-verification',
          () => '/admin/settings/mail/preview/email-verification' as const,
        )
        .with(
          'withdrawal',
          () => '/admin/settings/mail/preview/withdrawal' as const,
        )
        .exhaustive();
      const html = await match(kind)
        .with('password-reset', async () =>
          fetchMailPreviewHtml(path, drafts, previewLocale),
        )
        .with('form-confirmation', async () =>
          fetchMailPreviewHtml(path, drafts, previewLocale, {
            formTitle: previewLocale === 'en' ? 'Contact form' : 'お問い合わせ',
          }),
        )
        .with('email-verification', async () =>
          fetchMailPreviewHtml(path, drafts, previewLocale),
        )
        .with('withdrawal', async () =>
          fetchMailPreviewHtml(path, drafts, previewLocale),
        )
        .exhaustive();
      setPreviewTitle(
        match(kind)
          .with('password-reset', () =>
            t('ui.settings.mailPasswordResetHeading'),
          )
          .with('form-confirmation', () =>
            t('ui.settings.mailFormConfirmationHeading'),
          )
          .with('email-verification', () =>
            t('ui.settings.mailEmailVerificationHeading'),
          )
          .with('withdrawal', () => t('ui.settings.mailWithdrawalHeading'))
          .exhaustive(),
      );
      setPreviewHtml(html);
      setPreviewOpen(true);
    } catch {
      setPreviewError(t('ui.settings.mailPreviewFailed'));
    } finally {
      setPreviewBusy(false);
    }
  }

  /** プレビューを閉じる */
  function closePreview(): void {
    setPreviewOpen(false);
    setPreviewHtml(null);
  }

  return {
    previewError,
    previewBusy,
    previewOpen,
    previewHtml,
    previewTitle,
    runPreview,
    closePreview,
  };
}
