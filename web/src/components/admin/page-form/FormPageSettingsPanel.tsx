import {
  AdminFieldError,
  AdminLabel,
  AdminPanel,
  AdminSelect,
} from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { multilineFieldClass } from '@/lib/multilineFieldClass';
import { emailPartOptions } from './pageFormHelpers';
import type { PageFormSet, PageFormValues } from './pageFormTypes';

/** フォームページの送信・確認メール設定 */
export function FormPageSettingsPanel({
  values,
  set,
  fieldErrors,
}: {
  values: PageFormValues;
  set: PageFormSet;
  fieldErrors: Record<string, string>;
}) {
  const { t } = useAdminI18n();
  const emailParts = emailPartOptions(values.formParts);

  return (
    <AdminPanel title={t('ui.forms.formSettings')} className='space-y-3'>
      <div>
        <AdminLabel htmlFor='success-message'>
          {t('ui.forms.successMessage')}
        </AdminLabel>
        <textarea
          id='success-message'
          value={values.successMessage}
          onChange={(e) => set('successMessage', e.target.value)}
          rows={3}
          className={`${multilineFieldClass} mt-2 rounded border bg-slate-50 p-2 text-sm ${fieldErrors.successMessage ? 'border-red-500' : 'border-slate-300'}`}
          placeholder={t('ui.forms.successMessagePlaceholder')}
          aria-invalid={fieldErrors.successMessage ? true : undefined}
        />
        <AdminFieldError message={fieldErrors.successMessage} />
      </div>
      <label className='flex items-center gap-2 text-sm'>
        <input
          type='checkbox'
          checked={values.formSendConfirmationEmail}
          onChange={(e) => set('formSendConfirmationEmail', e.target.checked)}
        />
        {t('ui.forms.sendConfirmationEmail')}
      </label>
      {values.formSendConfirmationEmail && (
        <>
          <div>
            <AdminLabel htmlFor='confirmation-email-field'>
              {t('ui.forms.confirmationEmailField')}
            </AdminLabel>
            <AdminSelect
              id='confirmation-email-field'
              value={values.formConfirmationEmailFieldKey}
              onChange={(e) =>
                set('formConfirmationEmailFieldKey', e.target.value)
              }
              className='mt-2'
              error={fieldErrors.formConfirmationEmailFieldKey}
            >
              <option value=''>{t('ui.common.selectPlease')}</option>
              {emailParts.map((part) => (
                <option key={part.fieldKey} value={part.fieldKey}>
                  {typeof part.label === 'string' ? part.label : ''} (
                  {part.fieldKey})
                </option>
              ))}
            </AdminSelect>
            <AdminFieldError
              message={fieldErrors.formConfirmationEmailFieldKey}
            />
          </div>
          <div>
            <AdminLabel htmlFor='confirmation-email-footer'>
              {t('ui.forms.confirmationEmailFooter')}
            </AdminLabel>
            <p className='mt-1 text-sm text-slate-500'>
              {t('ui.forms.confirmationEmailFooterHint')}
            </p>
            <textarea
              id='confirmation-email-footer'
              value={values.formConfirmationEmailFooter}
              onChange={(e) =>
                set('formConfirmationEmailFooter', e.target.value)
              }
              rows={3}
              className={`${multilineFieldClass} mt-2 rounded border bg-slate-50 p-2 text-sm ${fieldErrors.formConfirmationEmailFooter ? 'border-red-500' : 'border-slate-300'}`.trim()}
              aria-invalid={
                fieldErrors.formConfirmationEmailFooter ? true : undefined
              }
            />
            <AdminFieldError
              message={fieldErrors.formConfirmationEmailFooter}
            />
          </div>
        </>
      )}
    </AdminPanel>
  );
}
