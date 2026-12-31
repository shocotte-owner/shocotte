import type { AdminTranslateFn } from '@/lib/adminI18nHelpers';

/** 管理一覧の総件数表示 */
export function AdminListCount({
  total,
  t,
}: {
  total: number;
  t: AdminTranslateFn;
}) {
  return (
    <p className='mb-3 text-sm text-slate-500'>
      {t('ui.lists.totalCount', { total })}
    </p>
  );
}
