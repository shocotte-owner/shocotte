import { AdminFieldError, AdminLabel } from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { optionsFromTextarea, optionsToTextarea } from '@/lib/formPartOptions';
import { multilineFieldClass } from '@/lib/multilineFieldClass';

/** フォームパーツの選択肢入力 */
export function FormPartOptionsEditor({
  options,
  onChange,
  index,
  error,
}: {
  options: string[];
  onChange: (options: string[]) => void;
  index: number;
  error?: string;
}) {
  const { t } = useAdminI18n();
  const fieldId = `part-options-${index}`;

  return (
    <div className='space-y-2'>
      <AdminLabel htmlFor={fieldId}>
        {t('ui.formParts.optionsLabel')}
      </AdminLabel>
      <textarea
        id={fieldId}
        className={`${multilineFieldClass} rounded border bg-slate-50 p-2 text-sm ${error ? 'border-red-500' : 'border-slate-300'}`}
        rows={4}
        value={optionsToTextarea(options)}
        onChange={(e) => onChange(optionsFromTextarea(e.target.value))}
        placeholder={t('ui.formParts.optionsPlaceholder')}
        aria-invalid={error ? true : undefined}
      />
      <AdminFieldError message={error} />
    </div>
  );
}
