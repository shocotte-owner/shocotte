import { MailEmailVerificationPanel } from '@/components/admin/mail-settings/MailEmailVerificationPanel';
import { MailFormConfirmationPanel } from '@/components/admin/mail-settings/MailFormConfirmationPanel';
import { MailPasswordResetPanel } from '@/components/admin/mail-settings/MailPasswordResetPanel';
import { MailSharedPanel } from '@/components/admin/mail-settings/MailSharedPanel';
import { MailWithdrawalPanel } from '@/components/admin/mail-settings/MailWithdrawalPanel';
import type { MailFields } from '@/components/admin/mail-settings/mailDrafts';
import type { MailPreviewKind } from '@/components/admin/mail-settings/useMailPreview';

/** 各メールテンプレートパネル群 */
export function MailTemplatePanels({
  fields,
  onChange,
  onPreview,
  disabled,
  previewBusy,
  fieldErrors,
}: {
  fields: MailFields;
  onChange: (key: string, value: string) => void;
  onPreview: (kind: MailPreviewKind) => void;
  disabled?: boolean;
  previewBusy: boolean;
  fieldErrors: Record<string, string>;
}) {
  return (
    <>
      <MailSharedPanel
        accentColor={fields.accentColor}
        sharedFooterHtml={fields.sharedFooterHtml}
        onChange={onChange}
        disabled={disabled}
        fieldErrors={fieldErrors}
      />
      <MailPasswordResetPanel
        subject={fields.passwordResetSubject}
        introHtml={fields.passwordResetIntroHtml}
        actionLabel={fields.passwordResetActionLabel}
        footerHtml={fields.passwordResetFooterHtml}
        onChange={onChange}
        onPreview={() => onPreview('password-reset')}
        disabled={disabled}
        previewBusy={previewBusy}
        fieldErrors={fieldErrors}
      />
      <MailFormConfirmationPanel
        subject={fields.formConfirmationSubject}
        introHtml={fields.formConfirmationIntroHtml}
        footerHtml={fields.formConfirmationFooterHtml}
        onChange={onChange}
        onPreview={() => onPreview('form-confirmation')}
        disabled={disabled}
        previewBusy={previewBusy}
        fieldErrors={fieldErrors}
      />
      <MailEmailVerificationPanel
        subject={fields.verifyEmailSubject}
        introHtml={fields.verifyEmailIntroHtml}
        actionLabel={fields.verifyEmailActionLabel}
        footerHtml={fields.verifyEmailFooterHtml}
        onChange={onChange}
        onPreview={() => onPreview('email-verification')}
        disabled={disabled}
        previewBusy={previewBusy}
        fieldErrors={fieldErrors}
      />
      <MailWithdrawalPanel
        subject={fields.withdrawalSubject}
        introHtml={fields.withdrawalIntroHtml}
        footerHtml={fields.withdrawalFooterHtml}
        onChange={onChange}
        onPreview={() => onPreview('withdrawal')}
        disabled={disabled}
        previewBusy={previewBusy}
        fieldErrors={fieldErrors}
      />
    </>
  );
}
