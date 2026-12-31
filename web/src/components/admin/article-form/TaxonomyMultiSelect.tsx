import { AdminFieldError, AdminLabel } from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { useContentEditLocale } from '@/hooks/useContentEditLocale';
import {
  resolveTaxonomyName,
  type TaxonomyOption,
} from '@/lib/taxonomyTranslatable';

/** カテゴリ・タグの複数選択 UI */
export function TaxonomyMultiSelect({
  label,
  options,
  selected,
  onChange,
  error,
}: {
  label: string;
  options: TaxonomyOption[];
  selected: number[];
  onChange: (ids: number[]) => void;
  error?: string;
}) {
  const { t } = useAdminI18n();
  const { editLocale, fallbackLocale } = useContentEditLocale();

  /** タクソノミー項目の選択状態を切替 */
  function toggle(id: number) {
    onChange(
      selected.includes(id)
        ? selected.filter((v) => v !== id)
        : [...selected, id],
    );
  }

  if (options.length === 0) {
    return (
      <div>
        <AdminLabel>{label}</AdminLabel>
        <p className='mt-2 text-xs text-slate-500'>
          {t('ui.common.notRegistered')}
        </p>
        <AdminFieldError message={error} />
      </div>
    );
  }

  return (
    <div>
      <AdminLabel>{label}</AdminLabel>
      <div className='mt-2 flex flex-wrap gap-2'>
        {options.map((opt) => {
          const active = selected.includes(opt.id);
          const optionLabel = resolveTaxonomyName(
            opt.nameMap,
            editLocale,
            fallbackLocale,
          );
          return (
            <button
              key={opt.id}
              type='button'
              onClick={() => toggle(opt.id)}
              className={`rounded border px-2 py-1 text-xs ${
                active
                  ? 'border-slate-500 bg-slate-200 text-slate-900'
                  : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {optionLabel}
            </button>
          );
        })}
      </div>
      <AdminFieldError message={error} />
    </div>
  );
}
