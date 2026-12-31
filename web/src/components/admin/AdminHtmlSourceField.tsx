import {
  AdminFieldError,
  AdminLabel,
  AdminTextarea,
} from '@/components/admin/ui';
import { multilineFieldClass } from '@/lib/multilineFieldClass';

/**
 * 設定向け HTML ソース欄（class を落とさない）
 */
export function AdminHtmlSourceField({
  id,
  label,
  hint,
  value,
  onChange,
  disabled,
  error,
}: {
  id: string;
  label: string;
  hint?: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  error?: string;
}) {
  return (
    <div>
      <AdminLabel htmlFor={id}>{label}</AdminLabel>
      {hint ? <p className='mt-1 text-sm text-slate-500'>{hint}</p> : null}
      <AdminTextarea
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        disabled={disabled}
        error={error}
        spellCheck={false}
        className={`${multilineFieldClass} mt-2 font-mono`}
      />
      <AdminFieldError message={error} />
    </div>
  );
}
