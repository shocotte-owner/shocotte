import { useState } from 'react';

/** 表示アイコン */
function EyeIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      width={20}
      height={20}
      viewBox='0 0 24 24'
      fill='none'
      stroke='currentColor'
      strokeWidth={1.5}
      aria-hidden
    >
      <path
        strokeLinecap='round'
        strokeLinejoin='round'
        d='M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4 12 4c4.638 0 8.573 3.07 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 20 12 20c-4.638 0-8.573-3.07-9.963-7.178z'
      />
      <path
        strokeLinecap='round'
        strokeLinejoin='round'
        d='M15 12a3 3 0 11-6 0 3 3 0 016 0z'
      />
    </svg>
  );
}

/** 非表示アイコン */
function EyeSlashIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      width={20}
      height={20}
      viewBox='0 0 24 24'
      fill='none'
      stroke='currentColor'
      strokeWidth={1.5}
      aria-hidden
    >
      <path
        strokeLinecap='round'
        strokeLinejoin='round'
        d='M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19 12 19c.931 0 1.856-.105 2.752-.313M15.5 6.5a10.043 10.043 0 015.357 3.43 1.001 1.001 0 01-.99 1.584m-12.634 0a1.01 1.01 0 01-.99-1.584 10.042 10.042 0 014.412-5.065M9.879 9.878L15.5 15.5M4.5 4.5l15 15'
      />
    </svg>
  );
}

const DEFAULT_SHOW = 'パスワードを表示';
const DEFAULT_HIDE = 'パスワードを非表示';

/** 表示／非表示を切り替えるトグル付きパスワード入力 */
export function PasswordInputWithToggle({
  id,
  value,
  onChange,
  disabled = false,
  autoComplete,
  required,
  autoFocus,
  name,
  placeholder,
  minLength,
  className = 'w-full rounded border p-2 pr-10 disabled:opacity-50',
  labelShow = DEFAULT_SHOW,
  labelHide = DEFAULT_HIDE,
  ariaInvalid,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  autoComplete?: string;
  required?: boolean;
  autoFocus?: boolean;
  name?: string;
  placeholder?: string;
  minLength?: number;
  className?: string;
  labelShow?: string;
  labelHide?: string;
  ariaInvalid?: boolean;
}) {
  const [visible, setVisible] = useState(false);

  return (
    <div className='relative'>
      <input
        id={id}
        name={name}
        type={visible ? 'text' : 'password'}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete={autoComplete}
        disabled={disabled}
        required={required}
        autoFocus={autoFocus}
        placeholder={placeholder}
        minLength={minLength}
        aria-invalid={ariaInvalid ? true : undefined}
        className={className}
      />
      <button
        type='button'
        disabled={disabled}
        aria-label={visible ? labelHide : labelShow}
        aria-pressed={visible}
        onClick={() => setVisible((v) => !v)}
        className='absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer rounded p-0.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 disabled:cursor-not-allowed disabled:opacity-50'
      >
        {visible ? (
          <EyeSlashIcon className='block' />
        ) : (
          <EyeIcon className='block' />
        )}
      </button>
    </div>
  );
}
