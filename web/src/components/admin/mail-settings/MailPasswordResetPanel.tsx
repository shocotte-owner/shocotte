import {
  MailHtmlField,
  MailTextField,
} from '@/components/admin/mail-settings/mailFieldInputs';
import {
  MEMBER_PASSWORD_RESET_EMAIL_ACTION_LABEL_KEY,
  MEMBER_PASSWORD_RESET_EMAIL_FOOTER_HTML_KEY,
  MEMBER_PASSWORD_RESET_EMAIL_INTRO_HTML_KEY,
  MEMBER_PASSWORD_RESET_EMAIL_SUBJECT_KEY,
} from '@/components/admin/mailSettingKeys';
import { AdminButton, AdminPanel } from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { settingFieldError } from '@/lib/validationErrors';

/** パスワード再設定メールテンプレート */
export function MailPasswordResetPanel({
  subject,
  introHtml,
  actionLabel,
  footerHtml,
  onChange,
  onPreview,
  disabled,
  previewBusy,
  fieldErrors,
}: {
  subject: string;
  introHtml: string;
  actionLabel: string;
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
          {t('ui.settings.mailPasswordResetHeading')}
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
        {t('ui.settings.mailPasswordResetPlaceholders')}
      </p>
      <MailTextField
        id='mail-pw-subject'
        label={t('ui.settings.mailPasswordResetSubject')}
        hint={t('ui.settings.mailFieldEmptyHint')}
        value={subject}
        onChange={(v) => onChange(MEMBER_PASSWORD_RESET_EMAIL_SUBJECT_KEY, v)}
        disabled={disabled}
        error={settingFieldError(
          fieldErrors,
          MEMBER_PASSWORD_RESET_EMAIL_SUBJECT_KEY,
        )}
      />
      <MailHtmlField
        id='mail-pw-intro'
        label={t('ui.settings.mailPasswordResetIntro')}
        hint={t('ui.settings.mailFieldEmptyHint')}
        value={introHtml}
        onChange={(v) =>
          onChange(MEMBER_PASSWORD_RESET_EMAIL_INTRO_HTML_KEY, v)
        }
        disabled={disabled}
        error={settingFieldError(
          fieldErrors,
          MEMBER_PASSWORD_RESET_EMAIL_INTRO_HTML_KEY,
        )}
      />
      <MailTextField
        id='mail-pw-action'
        label={t('ui.settings.mailPasswordResetAction')}
        hint={t('ui.settings.mailFieldEmptyHint')}
        value={actionLabel}
        onChange={(v) =>
          onChange(MEMBER_PASSWORD_RESET_EMAIL_ACTION_LABEL_KEY, v)
        }
        disabled={disabled}
        error={settingFieldError(
          fieldErrors,
          MEMBER_PASSWORD_RESET_EMAIL_ACTION_LABEL_KEY,
        )}
      />
      <MailHtmlField
        id='mail-pw-footer'
        label={t('ui.settings.mailPasswordResetFooter')}
        hint={t('ui.settings.mailFieldEmptyHint')}
        value={footerHtml}
        onChange={(v) =>
          onChange(MEMBER_PASSWORD_RESET_EMAIL_FOOTER_HTML_KEY, v)
        }
        disabled={disabled}
        error={settingFieldError(
          fieldErrors,
          MEMBER_PASSWORD_RESET_EMAIL_FOOTER_HTML_KEY,
        )}
      />
    </AdminPanel>
  );
}
