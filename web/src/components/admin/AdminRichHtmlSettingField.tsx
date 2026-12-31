import { RichTextEditor } from '@/components/admin/RichTextEditor';
import { AdminFieldError, AdminLabel } from '@/components/admin/ui';

/** 設定画面向けリッチテキスト HTML 欄 */
export function AdminRichHtmlSettingField({
  id,
  label,
  hint,
  value,
  onChange,
  disabled,
  error,
  minHeight = '8rem',
  placeholder,
}: {
  id: string;
  label: string;
  hint?: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  error?: string;
  minHeight?: string;
  placeholder?: string;
}) {
  return (
    <div>
      <AdminLabel htmlFor={id}>{label}</AdminLabel>
      {hint ? <p className='mt-1 text-sm text-slate-500'>{hint}</p> : null}
      <div
        id={id}
        className={`mt-2 ${disabled ? 'pointer-events-none opacity-50' : ''}`}
      >
        <RichTextEditor
          value={value}
          onChange={onChange}
          minHeight={minHeight}
          placeholder={placeholder}
        />
      </div>
      <AdminFieldError message={error} />
    </div>
  );
}
