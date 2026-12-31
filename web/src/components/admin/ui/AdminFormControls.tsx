import type { ComponentProps, ReactNode } from 'react';

/** 管理画面ラベル */
export function AdminLabel({
  htmlFor,
  children,
}: {
  htmlFor?: string;
  children: ReactNode;
}) {
  return (
    <label
      htmlFor={htmlFor}
      className='block text-sm font-semibold text-slate-900'
    >
      {children}
    </label>
  );
}

/** 管理画面入力 */
export function AdminInput({
  className = '',
  error,
  ...props
}: ComponentProps<'input'> & { error?: string }) {
  const hasError = Boolean(error);

  return (
    <input
      {...props}
      aria-invalid={hasError ? true : props['aria-invalid']}
      className={`w-full rounded border bg-slate-50 p-2 text-sm disabled:opacity-50 ${hasError ? 'border-red-500' : 'border-slate-300'} ${className}`.trim()}
    />
  );
}

/** 管理画面セレクト */
export function AdminSelect({
  className = '',
  error,
  ...props
}: ComponentProps<'select'> & { error?: string }) {
  const hasError = Boolean(error);

  return (
    <select
      {...props}
      aria-invalid={hasError ? true : props['aria-invalid']}
      className={`w-full cursor-pointer rounded border bg-slate-50 p-2 text-sm disabled:cursor-not-allowed disabled:opacity-50 ${hasError ? 'border-red-500' : 'border-slate-300'} ${className}`.trim()}
    />
  );
}

/** 管理画面テキストエリア */
export function AdminTextarea({
  className = '',
  error,
  ...props
}: ComponentProps<'textarea'> & { error?: string }) {
  const hasError = Boolean(error);

  return (
    <textarea
      {...props}
      aria-invalid={hasError ? true : props['aria-invalid']}
      className={`w-full rounded border bg-slate-50 p-2 text-sm disabled:opacity-50 ${hasError ? 'border-red-500' : 'border-slate-300'} ${className}`.trim()}
    />
  );
}

/** フィールド直下のバリデーションエラー */
export function AdminFieldError({ message }: { message?: string }) {
  if (!message) {
    return null;
  }

  return <p className='mt-1 text-sm text-red-600'>{message}</p>;
}
