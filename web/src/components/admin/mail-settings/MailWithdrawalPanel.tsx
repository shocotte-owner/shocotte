import {
  MailHtmlField,
  MailTextField,
} from '@/components/admin/mail-settings/mailFieldInputs';
import {
  MEMBER_WITHDRAWAL_EMAIL_FOOTER_HTML_KEY,
  MEMBER_WITHDRAWAL_EMAIL_INTRO_HTML_KEY,
  MEMBER_WITHDRAWAL_EMAIL_SUBJECT_KEY,
} from '@/components/admin/mailSettingKeys';
import { AdminButton, AdminPanel } from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { settingFieldError } from '@/lib/validationErrors';

/** 会員退会完了メールテンプレート */
export function MailWithdrawalPanel({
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
          {t('ui.settings.mailWithdrawalHeading')}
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
        {t('ui.settings.mailWithdrawalPlaceholders')}
      </p>
      <MailTextField
        id='mail-withdrawal-subject'
        label={t('ui.settings.mailWithdrawalSubject')}
        hint={t('ui.settings.mailFieldEmptyHint')}
        value={subject}
        onChange={(v) => onChange(MEMBER_WITHDRAWAL_EMAIL_SUBJECT_KEY, v)}
        disabled={disabled}
        error={settingFieldError(
          fieldErrors,
          MEMBER_WITHDRAWAL_EMAIL_SUBJECT_KEY,
        )}
      />
      <MailHtmlField
        id='mail-withdrawal-intro'
        label={t('ui.settings.mailWithdrawalIntro')}
        hint={t('ui.settings.mailFieldEmptyHint')}
        value={introHtml}
        onChange={(v) => onChange(MEMBER_WITHDRAWAL_EMAIL_INTRO_HTML_KEY, v)}
        disabled={disabled}
        error={settingFieldError(
          fieldErrors,
          MEMBER_WITHDRAWAL_EMAIL_INTRO_HTML_KEY,
        )}
      />
      <MailHtmlField
        id='mail-withdrawal-footer'
        label={t('ui.settings.mailWithdrawalFooter')}
        hint={t('ui.settings.mailFieldEmptyHint')}
        value={footerHtml}
        onChange={(v) => onChange(MEMBER_WITHDRAWAL_EMAIL_FOOTER_HTML_KEY, v)}
        disabled={disabled}
        error={settingFieldError(
          fieldErrors,
          MEMBER_WITHDRAWAL_EMAIL_FOOTER_HTML_KEY,
        )}
      />
    </AdminPanel>
  );
}
