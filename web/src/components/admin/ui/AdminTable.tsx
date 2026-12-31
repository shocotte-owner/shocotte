import type { ReactNode } from 'react';

/** 管理画面テーブルラッパー */
export function AdminTable({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`overflow-x-auto rounded border border-slate-300 ${className}`.trim()}
    >
      <table className='w-full text-left text-sm'>{children}</table>
    </div>
  );
}

/** 管理画面テーブル thead */
export function AdminTableHead({ children }: { children: ReactNode }) {
  return <thead className='bg-slate-100 text-slate-600'>{children}</thead>;
}

/** 管理画面テーブル tbody */
export function AdminTableBody({ children }: { children: ReactNode }) {
  return (
    <tbody className='divide-y divide-slate-200 bg-white'>{children}</tbody>
  );
}

/** 管理画面テーブル th */
export function AdminTableTh({
  children,
  className = '',
  ariaSort,
}: {
  children: ReactNode;
  className?: string;
  ariaSort?: 'none' | 'ascending' | 'descending' | 'other';
}) {
  return (
    <th className={`p-3 font-medium ${className}`.trim()} aria-sort={ariaSort}>
      {children}
    </th>
  );
}

/** 管理画面テーブル td */
export function AdminTableTd({
  children,
  className = '',
  colSpan,
}: {
  children: ReactNode;
  className?: string;
  colSpan?: number;
}) {
  return (
    <td className={`p-3 ${className}`.trim()} colSpan={colSpan}>
      {children}
    </td>
  );
}

/** ステータスバッジ */
export function AdminBadge({ children }: { children: ReactNode }) {
  return (
    <span className='rounded border border-slate-300 px-2 py-1 text-xs text-slate-700'>
      {children}
    </span>
  );
}
