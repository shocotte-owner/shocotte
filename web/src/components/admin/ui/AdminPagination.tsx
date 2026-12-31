import type { AdminTranslateFn } from '@/lib/adminI18nHelpers';
import { formatPaginationLabel } from '@/lib/pagination';
import type { PaginationLink } from '@/lib/types';

/** 管理一覧のページネーション（番号リンク UI・Laravel links） */
export function AdminPagination({
  links,
  onNavigate,
  busy = false,
  t,
}: {
  links: PaginationLink[];
  onNavigate: (url: string | null) => void;
  busy?: boolean;
  t: AdminTranslateFn;
}) {
  if (links.length <= 1) {
    return null;
  }

  return (
    <div className='flex justify-center gap-1'>
      {links.map((link, index) => (
        <button
          key={index}
          type='button'
          disabled={busy || !link.url}
          onClick={() => onNavigate(link.url)}
          className={`inline-flex h-8 cursor-pointer items-center rounded px-3 text-sm disabled:cursor-not-allowed ${
            link.active
              ? 'bg-indigo-600 text-white'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200 disabled:opacity-50'
          }`}
        >
          {formatPaginationLabel(link.label, t)}
        </button>
      ))}
    </div>
  );
}
