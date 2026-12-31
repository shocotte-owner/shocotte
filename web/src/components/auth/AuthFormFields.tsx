import { AlertBanner } from '@/components/AlertBanner';
import { PasswordInputWithToggle } from '@/components/PasswordInputWithToggle';
import { resolveAuthInputClassName } from '@/lib/formControlClass';

/** 認証フォームの入力フィールド */
export function AuthFormField({
  id,
  label,
  type = 'text',
  value,
  onChange,
  error,
  autoComplete,
  required,
  disabled,
  autoFocus,
  passwordShowLabel,
  passwordHideLabel,
  hideLabel = false,
  inputClassName,
}: {
  id: string;
  label: string;
  type?: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  autoComplete?: string;
  required?: boolean;
  disabled?: boolean;
  autoFocus?: boolean;
  passwordShowLabel?: string;
  passwordHideLabel?: string;
  /** true のとき label 要素を出さない（テーマ側見出し用） */
  hideLabel?: boolean;
  /** テーマの単行入力枠 class */
  inputClassName?: string;
}) {
  const isPassword = type === 'password';
  const hasError = Boolean(error);
  const resolvedInputClass = resolveAuthInputClassName(
    inputClassName,
    hasError,
  );
  const inputClass = isPassword
    ? `${resolvedInputClass} pr-10`
    : resolvedInputClass;

  return (
    <div>
      {hideLabel ? null : (
        <label htmlFor={id} className='mb-1 block text-sm font-medium'>
          {label}
        </label>
      )}
      {isPassword ? (
        <PasswordInputWithToggle
          id={id}
          value={value}
          onChange={onChange}
          autoComplete={autoComplete}
          required={required}
          disabled={disabled}
          autoFocus={autoFocus}
          labelShow={passwordShowLabel}
          labelHide={passwordHideLabel}
          ariaInvalid={hasError}
          className={inputClass}
        />
      ) : (
        <input
          id={id}
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete}
          required={required}
          disabled={disabled}
          autoFocus={autoFocus}
          aria-invalid={hasError ? true : undefined}
          className={inputClass}
        />
      )}
      {error && <p className='mt-1 text-sm text-red-600'>{error}</p>}
    </div>
  );
}

/** 認証フォームのエラー・成功バナー */
export function AuthFormAlerts({
  banner,
  tone = 'error',
}: {
  banner: string | null;
  tone?: 'error' | 'warning' | 'info' | 'success';
}) {
  if (!banner) {
    return null;
  }
  return (
    <div className='mb-2'>
      <AlertBanner tone={tone} message={banner} />
    </div>
  );
}
