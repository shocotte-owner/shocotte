import { AdminFieldError, AdminInput, AdminLabel } from '@/components/admin/ui';

/** 振込先の単一行入力 */
export function EcBankTextField({
  id,
  label,
  value,
  error,
  disabled,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  error?: string;
  disabled: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <div>
      <AdminLabel htmlFor={id}>{label}</AdminLabel>
      <AdminInput
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
      />
      <AdminFieldError message={error} />
    </div>
  );
}
