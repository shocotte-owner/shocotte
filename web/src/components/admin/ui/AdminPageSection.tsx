import type { ReactNode } from 'react';

/** 管理画面ページセクション（白カード） */
export function AdminPageSection({
  title,
  description,
  actions,
  children,
  className = '',
}: {
  title?: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`rounded-xl border border-slate-300 bg-white p-4 md:rounded md:p-5 print:rounded-none print:border-0 print:bg-transparent print:p-0 ${className}`.trim()}
    >
      {(title || description || actions) && (
        <div className='mb-4 flex flex-col gap-3 print:hidden md:mb-5 md:flex-row md:items-start md:justify-between md:gap-4'>
          <div>
            {title && <h2 className='text-lg font-bold'>{title}</h2>}
            {description && (
              <p className='mt-1 text-sm text-slate-500 whitespace-pre-line'>
                {description}
              </p>
            )}
          </div>
          {actions && (
            <div className='flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap'>
              {actions}
            </div>
          )}
        </div>
      )}
      {children}
    </section>
  );
}

/** 管理画面サブパネル */
export function AdminPanel({
  title,
  children,
  className = '',
}: {
  title?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`rounded border border-slate-300 p-4 ${className}`.trim()}>
      {title && <h3 className='font-semibold'>{title}</h3>}
      {children}
    </div>
  );
}

/** 管理画面 stat カード */
export function AdminStatCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: ReactNode;
  hint?: string;
}) {
  return (
    <div className='rounded border border-slate-300 p-4'>
      <p className='text-sm text-slate-600'>{label}</p>
      <p className='mt-4 text-2xl font-bold text-slate-900'>{value}</p>
      {hint && <p className='mt-3 text-xs text-slate-500'>{hint}</p>}
    </div>
  );
}
