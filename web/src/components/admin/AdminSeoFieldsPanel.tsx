import { useAdminI18n } from '@/hooks/useAdminI18n';
import { multilineFieldClass } from '@/lib/multilineFieldClass';
import { AdminInput, AdminLabel, AdminPanel } from './ui';

/** 記事・固定ページ共通の SEO 入力 */
export function AdminSeoFieldsPanel({
  metaTitle,
  metaDescription,
  onMetaTitleChange,
  onMetaDescriptionChange,
  fieldErrors,
  idPrefix,
  embedded = false,
  disabled = false,
}: {
  metaTitle: string;
  metaDescription: string;
  onMetaTitleChange: (value: string) => void;
  onMetaDescriptionChange: (value: string) => void;
  fieldErrors: Record<string, string>;
  idPrefix: string;
  embedded?: boolean;
  disabled?: boolean;
}) {
  const { t } = useAdminI18n();

  const fields = (
    <>
      <p className='text-xs text-slate-500'>{t('ui.forms.seo.hint')}</p>
      <div>
        <AdminLabel htmlFor={`${idPrefix}-meta-title`}>
          {t('ui.forms.seo.metaTitle')}
        </AdminLabel>
        <AdminInput
          id={`${idPrefix}-meta-title`}
          value={metaTitle}
          onChange={(e) => onMetaTitleChange(e.target.value)}
          className='mt-2'
          placeholder={t('ui.forms.seo.metaTitlePlaceholder')}
          error={fieldErrors.metaTitle}
          disabled={disabled}
        />
        {fieldErrors.metaTitle && (
          <p className='mt-1 text-sm text-red-600'>{fieldErrors.metaTitle}</p>
        )}
      </div>
      <div>
        <AdminLabel htmlFor={`${idPrefix}-meta-description`}>
          {t('ui.forms.seo.metaDescription')}
        </AdminLabel>
        <textarea
          id={`${idPrefix}-meta-description`}
          value={metaDescription}
          onChange={(e) => onMetaDescriptionChange(e.target.value)}
          className={`${multilineFieldClass} mt-2 rounded border bg-slate-50 p-2 text-sm ${fieldErrors.metaDescription ? 'border-red-500' : 'border-slate-300'}`}
          rows={3}
          placeholder={t('ui.forms.seo.metaDescriptionPlaceholder')}
          aria-invalid={fieldErrors.metaDescription ? true : undefined}
          disabled={disabled}
        />
        {fieldErrors.metaDescription && (
          <p className='mt-1 text-sm text-red-600'>
            {fieldErrors.metaDescription}
          </p>
        )}
      </div>
    </>
  );

  if (embedded) {
    return <div className='space-y-3'>{fields}</div>;
  }

  return (
    <AdminPanel title={t('ui.forms.seo.title')} className='space-y-3'>
      {fields}
    </AdminPanel>
  );
}
