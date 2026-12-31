import {
  MailHtmlField,
  MailTextField,
} from '@/components/admin/mail-settings/mailFieldInputs';
import {
  FORM_CONFIRMATION_EMAIL_FOOTER_HTML_KEY,
  FORM_CONFIRMATION_EMAIL_INTRO_HTML_KEY,
  FORM_CONFIRMATION_EMAIL_SUBJECT_KEY,
} from '@/components/admin/mailSettingKeys';
import { AdminButton, AdminPanel } from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { settingFieldError } from '@/lib/validationErrors';

/** フォーム確認メールテンプレート */
export function MailFormConfirmationPanel({
  subject,
  introHtml,
  footerHtml,
  onChange,
  onPreview,
  disabled,
  previewBusy,
  fieldErrors,
}: {
  subject: string;
  introHtml: string;
  footerHtml: string;
  onChange: (key: string, value: string) => void;
  onPreview: () => void;
  disabled?: boolean;
  previewBusy: boolean;
  fieldErrors: Record<string, string>;
}) {
  const { t } = useAdminI18n();

  return (
    <AdminPanel className='space-y-4'>
      <div className='flex flex-wrap items-center justify-between gap-2'>
        <h2 className='text-sm font-semibold text-slate-900'>
          {t('ui.settings.mailFormConfirmationHeading')}
        </h2>
        <AdminButton
          type='button'
          disabled={disabled || previewBusy}
          onClick={onPreview}
        >
          {t('ui.settings.mailPreview')}
        </AdminButton>
      </div>
      <p className='text-sm text-slate-500'>
        {t('ui.settings.mailFormConfirmationPlaceholders')}
      </p>
      <MailTextField
        id='mail-form-subject'
        label={t('ui.settings.mailFormConfirmationSubject')}
        hint={t('ui.settings.mailFieldEmptyHint')}
        value={subject}
        onChange={(v) => onChange(FORM_CONFIRMATION_EMAIL_SUBJECT_KEY, v)}
        disabled={disabled}
        error={settingFieldError(
          fieldErrors,
          FORM_CONFIRMATION_EMAIL_SUBJECT_KEY,
        )}
      />
      <MailHtmlField
        id='mail-form-intro'
        label={t('ui.settings.mailFormConfirmationIntro')}
        hint={t('ui.settings.mailFieldEmptyHint')}
        value={introHtml}
        onChange={(v) => onChange(FORM_CONFIRMATION_EMAIL_INTRO_HTML_KEY, v)}
        disabled={disabled}
        error={settingFieldError(
          fieldErrors,
          FORM_CONFIRMATION_EMAIL_INTRO_HTML_KEY,
        )}
      />
      <MailHtmlField
        id='mail-form-footer'
        label={t('ui.settings.mailFormConfirmationFooter')}
        hint={t('ui.settings.mailFormConfirmationFooterHint')}
        value={footerHtml}
        onChange={(v) => onChange(FORM_CONFIRMATION_EMAIL_FOOTER_HTML_KEY, v)}
        disabled={disabled}
        error={settingFieldError(
          fieldErrors,
          FORM_CONFIRMATION_EMAIL_FOOTER_HTML_KEY,
        )}
      />
    </AdminPanel>
  );
}
