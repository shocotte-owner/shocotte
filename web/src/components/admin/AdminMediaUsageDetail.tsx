import { useAdminBasePath } from '@/components/admin/AdminBasePathProvider';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { adminMediaPublicUrl } from '@/lib/adminMediaHelpers';
import { adminHref } from '@/lib/adminPath';
import Link from 'next/link';
import { match } from 'ts-pattern';
import type { MediaItemRow, MediaUsedInEntry } from './AdminMediaGrid';

/** 参照リンク一覧 */
function UsedInLinks({ entries }: { entries: MediaUsedInEntry[] }) {
  const { t } = useAdminI18n();
  const adminBasePath = useAdminBasePath();

  if (entries.length === 0) {
    return <p className='text-xs text-slate-500'>{t('ui.media.notInUse')}</p>;
  }

  return (
    <ul className='space-y-1'>
      {entries.map((entry) => (
        <li key={`${entry.type}-${entry.url}`}>
          <Link
            href={adminHref(entry.url, adminBasePath)}
            className='text-xs font-medium text-slate-700 underline hover:no-underline'
          >
            {match(entry.type)
              .with('article', () => t('ui.media.usageArticle'))
              .with('page', () => t('ui.media.usagePage'))
              .with('product', () => t('ui.media.usageProduct'))
              .with('setting', () => '')
              .otherwise(() => '')}
            {entry.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** 参照箇所と、その下の /storage パス */
export function MediaUsageDetail({
  item,
  entries,
}: {
  item: MediaItemRow;
  entries: MediaUsedInEntry[];
}) {
  const { t } = useAdminI18n();
  const storagePath = adminMediaPublicUrl(item.path);

  return (
    <>
      <p className='mb-1 text-xs font-semibold text-slate-600'>
        {t('ui.media.usedInHeading')}
      </p>
      <UsedInLinks entries={entries} />
      <div className='mt-2 flex items-center gap-2'>
        <p className='min-w-0 flex-1 break-all font-mono text-xs text-slate-700'>
          {storagePath}
        </p>
        <button
          type='button'
          className='inline-flex shrink-0 items-center justify-center rounded border border-slate-400 bg-slate-200 p-1.5 text-slate-800 hover:bg-slate-300'
          aria-label={t('ui.media.copyStoragePath')}
          title={t('ui.media.copyStoragePath')}
          onClick={() => {
            void navigator.clipboard.writeText(storagePath);
          }}
        >
          <MediaPathCopyIcon />
        </button>
      </div>
    </>
  );
}

/** パスをコピーするアイコン */
function MediaPathCopyIcon() {
  return (
    <svg
      viewBox='0 0 24 24'
      className='h-4 w-4'
      fill='none'
      stroke='currentColor'
      strokeWidth='1.75'
      aria-hidden='true'
    >
      <rect x='9' y='9' width='11' height='11' rx='1.5' />
      <path d='M5 15V5.5A1.5 1.5 0 0 1 6.5 4H15' />
    </svg>
  );
}
