import type { MediaItemRow } from '@/components/admin/AdminMediaGrid';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import {
  adminMediaFileExtensionLabel,
  adminMediaPublicUrl,
  isAdminMediaImage,
  isAdminMediaVideo,
} from '@/lib/adminMediaHelpers';

/** ピッカー用サムネまたはプレースホルダ */
function MediaPickerThumb({ item }: { item: MediaItemRow }) {
  const { t } = useAdminI18n();
  const url = adminMediaPublicUrl(item.path);

  if (isAdminMediaImage(item.mimeType)) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={url}
        alt={item.originalName}
        className='block aspect-square w-full rounded-t-lg object-cover'
      />
    );
  }

  const ext = adminMediaFileExtensionLabel(item.originalName);
  const label = ext
    ? ext
    : isAdminMediaVideo(item.mimeType)
      ? t('ui.media.videoFile')
      : t('ui.media.nonImageFile');

  return (
    <div
      className='flex aspect-square w-full items-center justify-center rounded-t-lg bg-slate-100 text-sm font-semibold uppercase text-slate-600'
      aria-hidden
    >
      {label.slice(0, 6)}
    </div>
  );
}

/** サムネカード */
function MediaPickerCard({
  item,
  onSelect,
}: {
  item: MediaItemRow;
  onSelect: (item: MediaItemRow) => void;
}) {
  return (
    <button
      type='button'
      onClick={() => onSelect(item)}
      className='mb-3 w-full break-inside-avoid overflow-hidden rounded-lg border border-slate-200 bg-white text-left shadow-sm transition hover:border-blue-400 hover:shadow-md'
      aria-label={item.originalName}
    >
      <MediaPickerThumb item={item} />
      <span className='line-clamp-2 px-2 py-1.5 text-xs text-slate-700'>
        {item.originalName}
      </span>
      <span className='line-clamp-1 px-2 pb-1.5 text-[10px] text-slate-500'>
        {item.mimeType}
      </span>
    </button>
  );
}

/** メディアピッカー用サムネグリッド */
export function MediaPickerGrid({
  items,
  onSelect,
}: {
  items: MediaItemRow[];
  onSelect: (item: MediaItemRow) => void;
}) {
  return (
    <div
      className='columns-2 gap-3 sm:columns-3 md:columns-4 lg:columns-5 xl:columns-6'
      data-testid='media-picker-grid'
    >
      {items.map((item) => (
        <MediaPickerCard key={item.id} item={item} onSelect={onSelect} />
      ))}
    </div>
  );
}
