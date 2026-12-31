import { AdminFlagSelect } from '@/components/admin/AdminFlagSelect';
import { AdminFieldError, AdminInput, AdminLabel } from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { settingFieldError } from '@/lib/validationErrors';
import {
  PUBLIC_FALLBACK_LOCALE_KEY,
  PUBLIC_I18N_ENABLED_KEY,
  PUBLIC_LOCALES_KEY,
  PUBLIC_PRIMARY_LOCALE_KEY,
} from './publicLocaleSettingKeys';

/** 公開多言語の ON/OFF と locale 一覧・主言語・フォールバック */
export function PublicLocaleSettingFields({
  publicI18nEnabled,
  publicLocales,
  publicPrimaryLocale,
  publicFallbackLocale,
  onChange,
  disabled,
  fieldErrors,
}: {
  publicI18nEnabled: string;
  publicLocales: string;
  publicPrimaryLocale: string;
  publicFallbackLocale: string;
  onChange: (key: string, value: string) => void;
  disabled?: boolean;
  fieldErrors: Record<string, string>;
}) {
  const { t } = useAdminI18n();
  const childDisabled = disabled || publicI18nEnabled !== '1';

  return (
    <div className='space-y-4'>
      <div>
        <AdminFlagSelect
          id='public-i18n-enabled'
          label={t('ui.settings.publicI18nEnabled')}
          value={publicI18nEnabled}
          onChange={(v) => onChange(PUBLIC_I18N_ENABLED_KEY, v)}
          disabled={disabled}
          error={settingFieldError(fieldErrors, PUBLIC_I18N_ENABLED_KEY)}
        />
        <p className='mt-1 text-sm text-slate-500'>
          {t('ui.settings.help.publicI18nEnabled')}
        </p>
      </div>
      <div className='space-y-4'>
        <div>
          <AdminLabel htmlFor='public-locales'>
            {t('ui.settings.publicLocales')}
          </AdminLabel>
          <AdminInput
            id='public-locales'
            value={publicLocales}
            disabled={childDisabled}
            onChange={(e) => onChange(PUBLIC_LOCALES_KEY, e.target.value)}
          />
          <AdminFieldError
            message={settingFieldError(fieldErrors, PUBLIC_LOCALES_KEY)}
          />
          <p className='mt-1 text-sm text-slate-500'>
            {t('ui.settings.help.publicLocales')}
          </p>
        </div>
        <div>
          <AdminLabel htmlFor='public-primary-locale'>
            {t('ui.settings.publicPrimaryLocale')}
          </AdminLabel>
          <AdminInput
            id='public-primary-locale'
            value={publicPrimaryLocale}
            disabled={childDisabled}
            onChange={(e) =>
              onChange(PUBLIC_PRIMARY_LOCALE_KEY, e.target.value)
            }
          />
          <AdminFieldError
            message={settingFieldError(fieldErrors, PUBLIC_PRIMARY_LOCALE_KEY)}
          />
        </div>
        <div>
          <AdminLabel htmlFor='public-fallback-locale'>
            {t('ui.settings.publicFallbackLocale')}
          </AdminLabel>
          <AdminInput
            id='public-fallback-locale'
            value={publicFallbackLocale}
            disabled={childDisabled}
            onChange={(e) =>
              onChange(PUBLIC_FALLBACK_LOCALE_KEY, e.target.value)
            }
          />
          <AdminFieldError
            message={settingFieldError(fieldErrors, PUBLIC_FALLBACK_LOCALE_KEY)}
          />
          <p className='mt-1 text-sm text-slate-500'>
            {t('ui.settings.help.publicFallbackLocale')}
          </p>
        </div>
      </div>
    </div>
  );
}
