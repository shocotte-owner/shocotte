import {
  MailHtmlField,
  MailTextField,
} from '@/components/admin/mail-settings/mailFieldInputs';
import {
  MAIL_ACCENT_COLOR_KEY,
  TRANSACTIONAL_MAIL_FOOTER_HTML_KEY,
} from '@/components/admin/mailSettingKeys';
import { AdminPanel } from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { settingFieldError } from '@/lib/validationErrors';

/** 共通レイアウト（アクセント色・共有フッター）設定 */
export function MailSharedPanel({
  accentColor,
  sharedFooterHtml,
  onChange,
  disabled,
  fieldErrors,
}: {
  accentColor: string;
  sharedFooterHtml: string;
  onChange: (key: string, value: string) => void;
  disabled?: boolean;
  fieldErrors: Record<string, string>;
}) {
  const { t } = useAdminI18n();

  return (
    <AdminPanel className='space-y-4'>
      <h2 className='text-sm font-semibold text-slate-900'>
        {t('ui.settings.mailSharedHeading')}
      </h2>
      <p className='text-sm text-slate-500'>
        {t('ui.settings.mailEmptyUsesDefault')}
      </p>
      <MailTextField
        id='mail-accent-color'
        label={t('ui.settings.mailAccentColor')}
        hint={t('ui.settings.mailAccentColorHint')}
        value={accentColor}
        onChange={(v) => onChange(MAIL_ACCENT_COLOR_KEY, v)}
        disabled={disabled}
        error={settingFieldError(fieldErrors, MAIL_ACCENT_COLOR_KEY)}
      />
      <MailHtmlField
        id='mail-shared-footer'
        label={t('ui.settings.mailSharedFooter')}
        hint={t('ui.settings.mailSharedFooterHint')}
        value={sharedFooterHtml}
        onChange={(v) => onChange(TRANSACTIONAL_MAIL_FOOTER_HTML_KEY, v)}
        disabled={disabled}
        error={settingFieldError(
          fieldErrors,
          TRANSACTIONAL_MAIL_FOOTER_HTML_KEY,
        )}
      />
    </AdminPanel>
  );
}
