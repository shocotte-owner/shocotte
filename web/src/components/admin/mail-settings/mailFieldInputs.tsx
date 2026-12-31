import { RichTextEditor } from '@/components/admin/RichTextEditor';
import { AdminFieldError, AdminInput, AdminLabel } from '@/components/admin/ui';

/** メール設定用 HTML（リッチテキスト）入力欄 */
export function MailHtmlField({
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
  hint: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  error?: string;
}) {
  return (
    <div>
      <AdminLabel htmlFor={id}>{label}</AdminLabel>
      <p className='mt-1 text-sm text-slate-500'>{hint}</p>
      <div
        id={id}
        className={`mt-2 ${disabled ? 'pointer-events-none opacity-50' : ''}`}
      >
        <RichTextEditor value={value} onChange={onChange} minHeight='8rem' />
      </div>
      <AdminFieldError message={error} />
    </div>
  );
}

/** メール設定用テキスト入力欄 */
export function MailTextField({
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
  hint: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  error?: string;
}) {
  return (
    <div>
      <AdminLabel htmlFor={id}>{label}</AdminLabel>
      <p className='mt-1 text-sm text-slate-500'>{hint}</p>
      <AdminInput
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        className='mt-2'
      />
      <AdminFieldError message={error} />
    </div>
  );
}
