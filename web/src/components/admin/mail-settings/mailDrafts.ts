import {
  FORM_CONFIRMATION_EMAIL_FOOTER_HTML_KEY,
  FORM_CONFIRMATION_EMAIL_INTRO_HTML_KEY,
  FORM_CONFIRMATION_EMAIL_SUBJECT_KEY,
  MAIL_ACCENT_COLOR_KEY,
  MEMBER_PASSWORD_RESET_EMAIL_ACTION_LABEL_KEY,
  MEMBER_PASSWORD_RESET_EMAIL_FOOTER_HTML_KEY,
  MEMBER_PASSWORD_RESET_EMAIL_INTRO_HTML_KEY,
  MEMBER_PASSWORD_RESET_EMAIL_SUBJECT_KEY,
  MEMBER_VERIFY_EMAIL_ACTION_LABEL_KEY,
  MEMBER_VERIFY_EMAIL_FOOTER_HTML_KEY,
  MEMBER_VERIFY_EMAIL_INTRO_HTML_KEY,
  MEMBER_VERIFY_EMAIL_SUBJECT_KEY,
  MEMBER_WITHDRAWAL_EMAIL_FOOTER_HTML_KEY,
  MEMBER_WITHDRAWAL_EMAIL_INTRO_HTML_KEY,
  MEMBER_WITHDRAWAL_EMAIL_SUBJECT_KEY,
  TRANSACTIONAL_MAIL_FOOTER_HTML_KEY,
} from '@/components/admin/mailSettingKeys';

/** メール設定フォームの値 */
export type MailFields = {
  accentColor: string;
  sharedFooterHtml: string;
  passwordResetSubject: string;
  passwordResetIntroHtml: string;
  passwordResetActionLabel: string;
  passwordResetFooterHtml: string;
  formConfirmationSubject: string;
  formConfirmationIntroHtml: string;
  formConfirmationFooterHtml: string;
  verifyEmailSubject: string;
  verifyEmailIntroHtml: string;
  verifyEmailActionLabel: string;
  verifyEmailFooterHtml: string;
  withdrawalSubject: string;
  withdrawalIntroHtml: string;
  withdrawalFooterHtml: string;
};

/** 設定キー向けの下書きマップを組み立てる */
export function buildDrafts(fields: MailFields): Record<string, string> {
  return {
    [MAIL_ACCENT_COLOR_KEY]: fields.accentColor,
    [TRANSACTIONAL_MAIL_FOOTER_HTML_KEY]: fields.sharedFooterHtml,
    [MEMBER_PASSWORD_RESET_EMAIL_SUBJECT_KEY]: fields.passwordResetSubject,
    [MEMBER_PASSWORD_RESET_EMAIL_INTRO_HTML_KEY]: fields.passwordResetIntroHtml,
    [MEMBER_PASSWORD_RESET_EMAIL_ACTION_LABEL_KEY]:
      fields.passwordResetActionLabel,
    [MEMBER_PASSWORD_RESET_EMAIL_FOOTER_HTML_KEY]:
      fields.passwordResetFooterHtml,
    [FORM_CONFIRMATION_EMAIL_SUBJECT_KEY]: fields.formConfirmationSubject,
    [FORM_CONFIRMATION_EMAIL_INTRO_HTML_KEY]: fields.formConfirmationIntroHtml,
    [FORM_CONFIRMATION_EMAIL_FOOTER_HTML_KEY]:
      fields.formConfirmationFooterHtml,
    [MEMBER_VERIFY_EMAIL_SUBJECT_KEY]: fields.verifyEmailSubject,
    [MEMBER_VERIFY_EMAIL_INTRO_HTML_KEY]: fields.verifyEmailIntroHtml,
    [MEMBER_VERIFY_EMAIL_ACTION_LABEL_KEY]: fields.verifyEmailActionLabel,
    [MEMBER_VERIFY_EMAIL_FOOTER_HTML_KEY]: fields.verifyEmailFooterHtml,
    [MEMBER_WITHDRAWAL_EMAIL_SUBJECT_KEY]: fields.withdrawalSubject,
    [MEMBER_WITHDRAWAL_EMAIL_INTRO_HTML_KEY]: fields.withdrawalIntroHtml,
    [MEMBER_WITHDRAWAL_EMAIL_FOOTER_HTML_KEY]: fields.withdrawalFooterHtml,
  };
}
