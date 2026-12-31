import {
  AdminFieldError,
  AdminLabel,
  AdminSelect,
} from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';

const FLAG_VALUES = ['1', '0'] as const;

/** 設定フラグ（1/0）の有効・無効セレクト */
export function AdminFlagSelect({
  id,
  label,
  value,
  onChange,
  disabled,
  error,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  error?: string;
}) {
  const { t } = useAdminI18n();

  return (
    <div className='space-y-2'>
      <AdminLabel htmlFor={id}>{label}</AdminLabel>
      <AdminSelect
        id={id}
        value={value || '1'}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        className='w-full'
      >
        {FLAG_VALUES.map((opt) => (
          <option key={opt} value={opt}>
            {opt === '1' ? t('ui.status.enabled') : t('ui.status.disabled')}
          </option>
        ))}
      </AdminSelect>
      <AdminFieldError message={error} />
    </div>
  );
}
