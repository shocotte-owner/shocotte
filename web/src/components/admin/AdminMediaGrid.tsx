import {
  AdminButton,
  AdminDesktopOnly,
  AdminIconActionButton,
  AdminListCard,
  AdminMobileList,
  AdminTable,
  AdminTableBody,
  AdminTableHead,
  AdminTableTd,
  AdminTableTh,
} from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import {
  adminMediaFileExtensionLabel,
  adminMediaPublicUrl,
  formatAdminMediaSize,
  isAdminMediaImage,
  isAdminMediaVideo,
} from '@/lib/adminMediaHelpers';
import { useState } from 'react';
import { MediaUsageDetail } from './AdminMediaUsageDetail';

/** 利用箇所 1 件 */
export type MediaUsedInEntry = {
  type: string;
  url: string;
  label: string;
};

/** メディア一覧行 */
export interface MediaItemRow {
  id: number;
  path: string;
  originalName: string;
  mimeType: string;
  size: number;
  createdAt: string | null;
  inUse?: boolean;
  usedIn?: MediaUsedInEntry[];
}

/** 小さいサムネまたは非画像プレースホルダ */
function AdminMediaThumb({ item }: { item: MediaItemRow }) {
  const { t } = useAdminI18n();
  const url = adminMediaPublicUrl(item.path);

  if (isAdminMediaImage(item.mimeType)) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={url}
        alt={item.originalName}
        className='h-10 w-10 rounded border border-slate-300 object-cover'
      />
    );
  }

  const ext = adminMediaFileExtensionLabel(item.originalName);
  const label =
    ext ||
    (isAdminMediaVideo(item.mimeType)
      ? t('ui.media.videoFile')
      : t('ui.media.nonImageFile'));

  return (
    <div
      className='flex h-10 w-10 items-center justify-center rounded border border-slate-300 bg-slate-100 text-[10px] font-semibold uppercase text-slate-600'
      aria-label={`${t('ui.media.nonImageFile')}: ${item.originalName}`}
    >
      {label.slice(0, 4)}
    </div>
  );
}

/** 利用中バッジ */
function InUseBadge() {
  const { t } = useAdminI18n();

  return (
    <span className='inline-flex items-center rounded-sm bg-emerald-600 px-1.5 py-0.5 text-xs font-medium text-white'>
      {t('ui.media.inUse')}
    </span>
  );
}

/** 行アクション */
function MediaRowActions({
  item,
  onRemove,
  expanded,
  onToggleExpand,
  compact,
}: {
  item: MediaItemRow;
  onRemove: (id: number, label?: string) => void;
  expanded: boolean;
  onToggleExpand: () => void;
  compact?: boolean;
}) {
  const { t } = useAdminI18n();
  const btnClass = compact ? 'px-3 py-1.5' : 'w-full';

  return (
    <>
      <AdminButton
        variant='secondary'
        className={btnClass}
        onClick={onToggleExpand}
        aria-expanded={expanded}
      >
        {expanded ? t('ui.media.hideUsage') : t('ui.media.showUsage')}
      </AdminButton>
      <a
        href={adminMediaPublicUrl(item.path)}
        target='_blank'
        rel='noopener noreferrer'
        className={`inline-flex items-center justify-center rounded border border-slate-400 bg-slate-200 text-sm font-semibold hover:bg-slate-300 ${compact ? 'px-3 py-1.5' : 'w-full px-4 py-2'}`}
      >
        {t('ui.media.openInNewTab')}
      </a>
      <AdminIconActionButton
        action='delete'
        onClick={() => onRemove(item.id, item.originalName)}
      />
    </>
  );
}

/** デスクトップ行 */
function MediaDesktopRow({
  item,
  onRemove,
}: {
  item: MediaItemRow;
  onRemove: (id: number, label?: string) => void;
}) {
  const { t, formatDateTime } = useAdminI18n();
  const [expanded, setExpanded] = useState(false);
  const usedIn = item.usedIn ?? [];

  return (
    <>
      <tr data-media-id={item.id}>
        <AdminTableTd>
          <AdminMediaThumb item={item} />
        </AdminTableTd>
        <AdminTableTd>
          <div className='flex flex-wrap items-center gap-2'>
            <span className='font-medium text-slate-900'>
              {item.originalName}
            </span>
            {item.inUse ? <InUseBadge /> : null}
          </div>
        </AdminTableTd>
        <AdminTableTd className='text-xs text-slate-600'>
          {item.mimeType || t('ui.common.dash')}
        </AdminTableTd>
        <AdminTableTd className='text-xs text-slate-600'>
          {formatAdminMediaSize(item.size)}
        </AdminTableTd>
        <AdminTableTd className='text-xs text-slate-600'>
          {item.createdAt
            ? formatDateTime(item.createdAt)
            : t('ui.common.dash')}
        </AdminTableTd>
        <AdminTableTd>
          <div className='flex flex-wrap gap-2'>
            <MediaRowActions
              item={item}
              onRemove={onRemove}
              expanded={expanded}
              onToggleExpand={() => setExpanded((v) => !v)}
              compact
            />
          </div>
        </AdminTableTd>
      </tr>
      {expanded ? (
        <tr>
          <AdminTableTd colSpan={6} className='bg-slate-50'>
            <MediaUsageDetail item={item} entries={usedIn} />
          </AdminTableTd>
        </tr>
      ) : null}
    </>
  );
}

/** メディア一覧テーブル（モバイル・デスクトップ） */
export function AdminMediaGrid({
  items,
  onRemove,
}: {
  items: MediaItemRow[];
  onRemove: (id: number, label?: string) => void;
}) {
  const { t, formatDateTime } = useAdminI18n();

  return (
    <>
      <AdminMobileList>
        {items.map((item) => (
          <MediaMobileCard
            key={item.id}
            item={item}
            onRemove={onRemove}
            formatDateTime={formatDateTime}
          />
        ))}
      </AdminMobileList>

      <AdminDesktopOnly>
        <AdminTable>
          <AdminTableHead>
            <tr>
              <AdminTableTh>{t('ui.media.columnThumb')}</AdminTableTh>
              <AdminTableTh>{t('ui.media.columnName')}</AdminTableTh>
              <AdminTableTh>{t('ui.media.columnMime')}</AdminTableTh>
              <AdminTableTh>{t('ui.media.columnSize')}</AdminTableTh>
              <AdminTableTh>{t('ui.common.dateTime')}</AdminTableTh>
              <AdminTableTh>{t('ui.common.operation')}</AdminTableTh>
            </tr>
          </AdminTableHead>
          <AdminTableBody>
            {items.map((item) => (
              <MediaDesktopRow key={item.id} item={item} onRemove={onRemove} />
            ))}
          </AdminTableBody>
        </AdminTable>
      </AdminDesktopOnly>
    </>
  );
}

/** モバイルカード */
function MediaMobileCard({
  item,
  onRemove,
  formatDateTime,
}: {
  item: MediaItemRow;
  onRemove: (id: number, label?: string) => void;
  formatDateTime: (iso: string) => string;
}) {
  const { t } = useAdminI18n();
  const [expanded, setExpanded] = useState(false);
  const usedIn = item.usedIn ?? [];

  return (
    <AdminListCard
      title={
        <span className='flex flex-wrap items-center gap-2 text-base font-semibold text-slate-900'>
          {item.originalName}
          {item.inUse ? <InUseBadge /> : null}
        </span>
      }
      subtitle={`${item.mimeType || t('ui.common.dash')} · ${formatAdminMediaSize(item.size)}`}
      badge={<AdminMediaThumb item={item} />}
      meta={
        item.createdAt ? formatDateTime(item.createdAt) : t('ui.common.dash')
      }
      actions={
        <div className='space-y-2'>
          <MediaRowActions
            item={item}
            onRemove={onRemove}
            expanded={expanded}
            onToggleExpand={() => setExpanded((v) => !v)}
          />
          {expanded ? (
            <div className='rounded border border-slate-200 bg-slate-50 p-2'>
              <MediaUsageDetail item={item} entries={usedIn} />
            </div>
          ) : null}
        </div>
      }
    />
  );
}
