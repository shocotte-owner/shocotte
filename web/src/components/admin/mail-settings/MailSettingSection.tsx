import {
  buildDrafts,
  type MailFields,
} from '@/components/admin/mail-settings/mailDrafts';
import { MailTemplatePanels } from '@/components/admin/mail-settings/MailTemplatePanels';
import { useMailPreview } from '@/components/admin/mail-settings/useMailPreview';
import { MailPreviewModal } from '@/components/admin/MailPreviewModal';

/** トランザクションメール設定セクション */
export function MailSettingSection({
  accentColor,
  sharedFooterHtml,
  passwordResetSubject,
  passwordResetIntroHtml,
  passwordResetActionLabel,
  passwordResetFooterHtml,
  formConfirmationSubject,
  formConfirmationIntroHtml,
  formConfirmationFooterHtml,
  verifyEmailSubject,
  verifyEmailIntroHtml,
  verifyEmailActionLabel,
  verifyEmailFooterHtml,
  withdrawalSubject,
  withdrawalIntroHtml,
  withdrawalFooterHtml,
  previewLocale,
  onChange,
  disabled,
  fieldErrors,
}: MailFields & {
  previewLocale: string;
  onChange: (key: string, value: string) => void;
  disabled?: boolean;
  fieldErrors: Record<string, string>;
}) {
  const fields: MailFields = {
    accentColor,
    sharedFooterHtml,
    passwordResetSubject,
    passwordResetIntroHtml,
    passwordResetActionLabel,
    passwordResetFooterHtml,
    formConfirmationSubject,
    formConfirmationIntroHtml,
    formConfirmationFooterHtml,
    verifyEmailSubject,
    verifyEmailIntroHtml,
    verifyEmailActionLabel,
    verifyEmailFooterHtml,
    withdrawalSubject,
    withdrawalIntroHtml,
    withdrawalFooterHtml,
  };
  const preview = useMailPreview(buildDrafts(fields), previewLocale);

  return (
    <div className='space-y-6'>
      <MailTemplatePanels
        fields={fields}
        onChange={onChange}
        onPreview={(kind) => void preview.runPreview(kind)}
        disabled={disabled}
        previewBusy={preview.previewBusy}
        fieldErrors={fieldErrors}
      />
      {preview.previewError ? (
        <p className='text-sm text-red-600'>{preview.previewError}</p>
      ) : null}
      <MailPreviewModal
        open={preview.previewOpen}
        title={preview.previewTitle}
        html={preview.previewHtml}
        onClose={preview.closePreview}
      />
    </div>
  );
}
