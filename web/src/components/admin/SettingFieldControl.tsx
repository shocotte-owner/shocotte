import { AdminFlagSelect } from '@/components/admin/AdminFlagSelect';
import {
  AdminFieldError,
  AdminInput,
  AdminLabel,
  AdminSelect,
  AdminTextarea,
} from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { settingFieldError } from '@/lib/validationErrors';
import { match } from 'ts-pattern';

/** 設定フィールドの入力種別（API type と一致） */
export type SettingFieldType =
  | 'text'
  | 'textarea'
  | 'boolean'
  | 'select'
  | 'number'
  | 'path'
  | 'html'
  | 'json'
  | 'color'
  | 'media';

/** 設定行（キー・値・公開可否・型メタ） */
export interface SettingRow {
  key: string;
  value: string | null;
  publicVisible: boolean;
  type?: SettingFieldType;
  options?: string[] | null;
  helpKey?: string | null;
}

/** boolean 以外の入力本体 */
function TypedSettingInput({
  id,
  type,
  value,
  options,
  onChange,
  disabled,
  error,
  optionLabel,
}: {
  id: string;
  type: SettingFieldType;
  value: string;
  options?: string[] | null;
  onChange: (value: string) => void;
  disabled?: boolean;
  error?: string;
  optionLabel?: (value: string) => string;
}) {
  return match(type)
    .with('textarea', 'html', 'json', () => (
      <AdminTextarea
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        rows={type === 'textarea' ? 4 : 6}
        className='mt-2'
        error={error}
      />
    ))
    .with('select', () => (
      <AdminSelect
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        className='mt-2'
        error={error}
      >
        {(options ?? []).map((opt) => (
          <option key={opt} value={opt}>
            {optionLabel ? optionLabel(opt) : opt}
          </option>
        ))}
      </AdminSelect>
    ))
    .with('number', () => (
      <AdminInput
        id={id}
        type='number'
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        className='mt-2'
        error={error}
      />
    ))
    .otherwise(() => (
      <AdminInput
        id={id}
        type='text'
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        className='mt-2'
        error={error}
        autoComplete={type === 'path' ? 'off' : undefined}
      />
    ));
}

/** boolean 設定行 */
function BooleanSettingField({
  row,
  label,
  onChange,
  disabled,
  error,
  help,
}: {
  row: SettingRow;
  label: string;
  onChange: (key: string, value: string) => void;
  disabled?: boolean;
  error?: string;
  help?: string;
}) {
  return (
    <div className='space-y-1'>
      <AdminFlagSelect
        id={`setting-${row.key}`}
        label={label}
        value={row.value ?? '0'}
        onChange={(v) => onChange(row.key, v)}
        disabled={disabled}
        error={error}
      />
      {help ? <p className='text-xs text-slate-500'>{help}</p> : null}
    </div>
  );
}

/**
 * 型に応じた設定入力コントロール
 */
export function SettingFieldControl({
  row,
  label,
  onChange,
  disabled,
  fieldErrors = {},
  optionLabel,
}: {
  row: SettingRow;
  label: string;
  onChange: (key: string, value: string) => void;
  disabled?: boolean;
  fieldErrors?: Record<string, string>;
  optionLabel?: (value: string) => string;
}) {
  const { t } = useAdminI18n();
  const id = `setting-${row.key}`;
  const error = settingFieldError(fieldErrors, row.key);
  const type = row.type ?? 'text';
  const help = row.helpKey ? t(row.helpKey) : undefined;

  if (type === 'boolean') {
    return (
      <BooleanSettingField
        row={row}
        label={label}
        onChange={onChange}
        disabled={disabled}
        error={error}
        help={help}
      />
    );
  }

  return (
    <div>
      <AdminLabel htmlFor={id}>
        {label}
        {row.publicVisible ? (
          <span className='ml-2 text-xs font-normal text-slate-400'>
            {t('ui.common.publicBadge')}
          </span>
        ) : null}
      </AdminLabel>
      <TypedSettingInput
        id={id}
        type={type}
        value={row.value ?? ''}
        options={row.options}
        onChange={(v) => onChange(row.key, v)}
        disabled={disabled}
        error={error}
        optionLabel={optionLabel}
      />
      {help ? <p className='mt-1 text-xs text-slate-500'>{help}</p> : null}
      <AdminFieldError message={error} />
    </div>
  );
}
