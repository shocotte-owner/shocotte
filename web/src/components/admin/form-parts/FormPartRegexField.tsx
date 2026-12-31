import { AdminFieldError, AdminInput, AdminLabel } from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import type { AdminFormPartWire } from '@/lib/types';

/** 正規表現フィールド */
export function FormPartRegexField({
  part,
  index,
  onChange,
  error,
  onClearFieldError,
}: {
  part: AdminFormPartWire;
  index: number;
  onChange: (part: AdminFormPartWire) => void;
  error?: string;
  onClearFieldError?: (key: string) => void;
}) {
  const { t } = useAdminI18n();

  return (
    <div>
      <AdminLabel htmlFor={`part-regex-${index}`}>
        {t('ui.formParts.regexLabel')}
      </AdminLabel>
      <AdminInput
        id={`part-regex-${index}`}
        value={part.validationRegex ?? ''}
        onChange={(e) => {
          onClearFieldError?.(`formParts.${index}.validationRegex`);
          onChange({ ...part, validationRegex: e.target.value });
        }}
        className='mt-2 font-mono text-xs'
        placeholder='^[A-Z0-9]+$'
        required
        error={error}
      />
      <AdminFieldError message={error} />
    </div>
  );
}
