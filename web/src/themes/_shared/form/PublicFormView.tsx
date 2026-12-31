'use client';

import { AuthFormAlerts } from '@/components/auth/AuthFormFields';
import { LocalizedPublicLink } from '@/components/site/LocalizedPublicLink';
import { PublicFormPartField } from '@/components/site/public-form/PublicFormPartField';
import { usePublicI18n } from '@/hooks/usePublicI18n';
import { formAlertBanner } from '@/lib/formAlertBanner';
import {
  formAccentSubmitClass,
  formMutedTextClass,
} from '@/lib/formControlClass';
import type { PublicFormData } from '@/lib/types';
import { usePublicForm } from './usePublicForm';

/** PublicFormView の props */
export type PublicFormViewProps = {
  form: PublicFormData;
  /** false のとき見出しを描画しない（テーマ FormPage が h1 を持つ場合） */
  showTitle?: boolean;
  className?: string;
};

/** 公開フォーム既定 UI（usePublicForm + パーツ描画） */
export function PublicFormView({
  form,
  showTitle = true,
  className,
}: PublicFormViewProps) {
  const { t } = usePublicI18n();
  const {
    values,
    banner,
    fieldErrors,
    busy,
    sentMessage,
    isEmpty,
    isSubmitted,
    submit,
    setValue,
  } = usePublicForm(form);

  const rootClassName = ['space-y-4', className].filter(Boolean).join(' ');
  const formClassName = showTitle ? 'max-w-lg space-y-4' : 'w-full space-y-4';

  if (isEmpty) {
    return (
      <div className={rootClassName}>
        {showTitle ? (
          <h1 className='text-2xl font-bold'>{form.title}</h1>
        ) : null}
        <p className={formMutedTextClass}>{t('ui.form.empty')}</p>
      </div>
    );
  }

  if (isSubmitted) {
    return (
      <div className={rootClassName}>
        {showTitle ? <h2 className='text-xl font-bold'>{form.title}</h2> : null}
        <p>{sentMessage}</p>
        <LocalizedPublicLink href='/' className='text-accent hover:underline'>
          {t('ui.common.backToTop')}
        </LocalizedPublicLink>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className={formClassName} noValidate>
      {showTitle ? <h1 className='text-2xl font-bold'>{form.title}</h1> : null}
      <AuthFormAlerts banner={formAlertBanner(banner, fieldErrors)} />
      {form.parts.map((part) => (
        <PublicFormPartField
          key={part.fieldKey}
          part={part}
          value={values[part.fieldKey] ?? ''}
          onChange={(v) => setValue(part.fieldKey, v)}
          error={fieldErrors[part.fieldKey]}
          disabled={busy}
        />
      ))}
      <button type='submit' disabled={busy} className={formAccentSubmitClass}>
        {busy ? t('ui.common.submitting') : t('ui.common.submit')}
      </button>
    </form>
  );
}
