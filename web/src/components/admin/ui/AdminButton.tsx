'use client';

import { useAdminBasePath } from '@/components/admin/AdminBasePathProvider';
import { adminHref } from '@/lib/adminPath';
import Link from 'next/link';
import type { ComponentProps, ReactNode } from 'react';

/** 管理画面ボタンの見た目バリアント */
type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

/** 管理画面ボタン共通クラス */
export function adminButtonClass(
  variant: ButtonVariant = 'primary',
  className = '',
): string {
  const base =
    'inline-flex cursor-pointer items-center justify-center rounded border px-4 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50';

  const variants: Record<ButtonVariant, string> = {
    primary: 'border-slate-400 bg-slate-200 text-slate-900 hover:bg-slate-300',
    secondary: 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50',
    ghost:
      'border-transparent bg-transparent text-slate-600 hover:bg-slate-100',
    danger: 'border-red-300 bg-red-50 text-red-700 hover:bg-red-100',
  };

  return `${base} ${variants[variant]} ${className}`.trim();
}

/** 管理画面ボタン */
export function AdminButton({
  variant = 'primary',
  className = '',
  ...props
}: ComponentProps<'button'> & { variant?: ButtonVariant }) {
  return (
    <button
      className={adminButtonClass(variant, className)}
      type={props.type ?? 'button'}
      {...props}
    />
  );
}

/** 管理画面リンクボタン（href は /admin/... 正規形で渡し、実行時にベースを差し替える） */
export function AdminButtonLink({
  href,
  variant = 'primary',
  className = '',
  children,
}: {
  href: string;
  variant?: ButtonVariant;
  className?: string;
  children: ReactNode;
}) {
  const basePath = useAdminBasePath();

  return (
    <Link
      href={adminHref(href, basePath)}
      className={adminButtonClass(variant, className)}
    >
      {children}
    </Link>
  );
}
