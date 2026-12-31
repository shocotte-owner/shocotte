import {
  MailHtmlField,
  MailTextField,
} from '@/components/admin/mail-settings/mailFieldInputs';
import { AdminButton, AdminPanel } from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { useLocaleIndependentFieldsDisabled } from '@/hooks/useLocaleIndependentFieldsDisabled';
import type {
  EcMailKindDef,
  EcMailKindSettings,
} from '@/modules/ec/ecMailKinds';

/** 購入者メール 1 種別の編集パネル */
export function EcMailKindPanel({
  def,
  kind,
  editLocale,
  onEnabledChange,
  onTextChange,
  onPreview,
  disabled,
  previewBusy,
}: {
  def: EcMailKindDef;
  kind: EcMailKindSettings;
  editLocale: string;
  onEnabledChange: (enabled: boolean) => void;
  onTextChange: (
    field: 'subject' | 'introHtml' | 'footerHtml',
    value: string,
  ) => void;
  onPreview: () => void;
  disabled?: boolean;
  previewBusy: boolean;
}) {
  const { t } = useAdminI18n();
  const idPrefix = `ec-mail-${def.apiKind}`;
  const enabledDisabled = useLocaleIndependentFieldsDisabled(Boolean(disabled));

  return (
    <AdminPanel className='space-y-4'>
      <div className='flex flex-wrap items-center justify-between gap-2'>
        <h2 className='text-sm font-semibold text-slate-900'>
          {t(def.headingKey)}
        </h2>
        <AdminButton
          type='button'
          disabled={disabled || previewBusy}
          onClick={onPreview}
        >
          {t('ui.settings.mailPreview')}
        </AdminButton>
      </div>
      <p className='text-sm text-slate-500'>{t(def.placeholdersKey)}</p>
      <label
        className={`flex items-center gap-2 text-sm text-slate-800 ${
          enabledDisabled ? 'opacity-50' : ''
        }`}
      >
        <input
          type='checkbox'
          className='size-4 rounded border-slate-300'
          checked={kind.enabled}
          disabled={enabledDisabled}
          onChange={(e) => onEnabledChange(e.target.checked)}
        />
        <span>{t('ui.ec.mailSendEnabled')}</span>
      </label>
      <MailTextField
        id={`${idPrefix}-subject`}
        label={t('ui.ec.mailSubject')}
        hint={t('ui.settings.mailFieldEmptyHint')}
        value={kind.subject[editLocale] ?? ''}
        onChange={(v) => onTextChange('subject', v)}
        disabled={disabled}
      />
      <MailHtmlField
        id={`${idPrefix}-intro`}
        label={t('ui.ec.mailIntroHtml')}
        hint={t('ui.settings.mailFieldEmptyHint')}
        value={kind.introHtml[editLocale] ?? ''}
        onChange={(v) => onTextChange('introHtml', v)}
        disabled={disabled}
      />
      <MailHtmlField
        id={`${idPrefix}-footer`}
        label={t('ui.ec.mailFooterHtml')}
        hint={t('ui.settings.mailFieldEmptyHint')}
        value={kind.footerHtml[editLocale] ?? ''}
        onChange={(v) => onTextChange('footerHtml', v)}
        disabled={disabled}
      />
    </AdminPanel>
  );
}
