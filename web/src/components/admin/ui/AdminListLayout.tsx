import type { ReactNode } from 'react';

/** モバイル専用リスト（md 未満） */
export function AdminMobileList({ children }: { children: ReactNode }) {
  return <div className='space-y-3 md:hidden'>{children}</div>;
}

/** デスクトップ専用ブロック（md 以上） */
export function AdminDesktopOnly({ children }: { children: ReactNode }) {
  return <div className='hidden md:block'>{children}</div>;
}

/** モバイル向けリストカード */
export function AdminListCard({
  title,
  subtitle,
  badge,
  meta,
  actions,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  badge?: ReactNode;
  meta?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <article className='rounded-xl border border-slate-300 bg-slate-50 p-4'>
      <div className='flex items-start justify-between gap-3'>
        <div className='min-w-0 flex-1'>{title}</div>
        {badge}
      </div>
      {subtitle && <p className='mt-2 text-sm text-slate-600'>{subtitle}</p>}
      {meta && <p className='mt-2 text-xs text-slate-500'>{meta}</p>}
      {actions && (
        <div className='mt-4 flex flex-wrap items-center gap-2'>{actions}</div>
      )}
    </article>
  );
}
