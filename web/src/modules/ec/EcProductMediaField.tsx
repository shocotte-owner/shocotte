import {
  AdminButton,
  AdminFieldError,
  AdminLabel,
} from '@/components/admin/ui';
import type { AdminTranslateFn } from '@/lib/adminI18nHelpers';
import { adminMediaPublicUrl } from '@/lib/adminMediaHelpers';
import {
  EC_PRODUCT_MEDIA_MAX,
  type EcProductFormState,
  type EcProductMediaItem,
} from '@/modules/ec/types';
import type { Dispatch, SetStateAction } from 'react';

/** 商品画像の選択・並べ替え・プレビュー（全体表示・最大 3） */
export function EcProductMediaField({
  form,
  disabled,
  fieldErrors,
  setForm,
  clearFieldError,
  onOpenPicker,
  previewAlt,
  t,
}: {
  form: EcProductFormState;
  disabled: boolean;
  fieldErrors: Record<string, string>;
  setForm: Dispatch<SetStateAction<EcProductFormState>>;
  clearFieldError: (key: string) => void;
  onOpenPicker: () => void;
  previewAlt: string;
  t: AdminTranslateFn;
}) {
  const items = form.mediaItems;
  const atMax = items.length >= EC_PRODUCT_MEDIA_MAX;

  return (
    <div>
      <AdminLabel>{t('ui.ec.productMedia')}</AdminLabel>
      <p className='mt-1 text-xs text-slate-500'>
        {t('ui.ec.productMediaHint', { max: EC_PRODUCT_MEDIA_MAX })}
      </p>

      <EcProductMediaPreview items={items} alt={previewAlt} t={t} />

      {items.length > 0 ? (
        <ul className='mt-3 space-y-2'>
          {items.map((item, index) => (
            <EcProductMediaRow
              key={`${item.id}-${index}`}
              item={item}
              index={index}
              total={items.length}
              disabled={disabled}
              alt={previewAlt}
              onMove={(from, to) => {
                setForm((prev) => ({
                  ...prev,
                  mediaItems: moveMediaItem(prev.mediaItems, from, to),
                }));
                clearFieldError('mediaIds');
              }}
              onRemove={() => {
                setForm((prev) => ({
                  ...prev,
                  mediaItems: prev.mediaItems.filter((_, i) => i !== index),
                }));
                clearFieldError('mediaIds');
              }}
              t={t}
            />
          ))}
        </ul>
      ) : null}

      <div className='mt-3 flex flex-wrap gap-2'>
        <AdminButton
          type='button'
          variant='secondary'
          onClick={onOpenPicker}
          disabled={disabled || atMax}
        >
          {t('ui.mediaPicker.title')}
        </AdminButton>
        {atMax ? (
          <p className='self-center text-xs text-slate-500'>
            {t('ui.ec.productMediaMaxReached', { max: EC_PRODUCT_MEDIA_MAX })}
          </p>
        ) : null}
      </div>
      <AdminFieldError message={fieldErrors.mediaIds} />
    </div>
  );
}

/** 保存前プレビュー（全体表示） */
function EcProductMediaPreview({
  items,
  alt,
  t,
}: {
  items: EcProductMediaItem[];
  alt: string;
  t: AdminTranslateFn;
}) {
  if (items.length === 0) {
    return (
      <div
        className='mt-3 flex min-h-32 items-center justify-center rounded border border-dashed border-slate-300 bg-slate-50 px-3 py-6 text-sm text-slate-500'
        data-testid='ec-product-media-preview-empty'
      >
        {t('ui.ec.productMediaPreviewEmpty')}
      </div>
    );
  }

  return (
    <div
      className='mt-3 space-y-3 rounded border border-slate-200 bg-slate-50 p-3'
      data-testid='ec-product-media-preview'
    >
      <p className='text-xs font-medium text-slate-600'>
        {t('ui.ec.productMediaPreview')}
      </p>
      {items.map((item, index) => (
        // eslint-disable-next-line @next/next/no-img-element -- 管理プレビュー
        <img
          key={`preview-${item.id}-${index}`}
          src={adminMediaPublicUrl(item.path)}
          alt={alt}
          className='mx-auto max-h-64 w-full object-contain'
        />
      ))}
    </div>
  );
}

/** 1 枚分の操作行 */
function EcProductMediaRow({
  item,
  index,
  total,
  disabled,
  alt,
  onMove,
  onRemove,
  t,
}: {
  item: EcProductMediaItem;
  index: number;
  total: number;
  disabled: boolean;
  alt: string;
  onMove: (from: number, to: number) => void;
  onRemove: () => void;
  t: AdminTranslateFn;
}) {
  return (
    <li className='flex flex-wrap items-center gap-2 rounded border border-slate-200 bg-white p-2'>
      {/* eslint-disable-next-line @next/next/no-img-element -- 管理サムネ */}
      <img
        src={adminMediaPublicUrl(item.path)}
        alt={alt}
        className='h-14 w-14 shrink-0 object-contain'
      />
      <span className='min-w-0 flex-1 truncate text-xs text-slate-600'>
        {t('ui.ec.productMediaOrder', { n: index + 1 })}
      </span>
      <div className='flex flex-wrap gap-1'>
        <AdminButton
          type='button'
          variant='secondary'
          disabled={disabled || index === 0}
          onClick={() => onMove(index, index - 1)}
          aria-label={t('ui.ec.productMediaMoveUp')}
        >
          {t('ui.ec.productMediaMoveUp')}
        </AdminButton>
        <AdminButton
          type='button'
          variant='secondary'
          disabled={disabled || index >= total - 1}
          onClick={() => onMove(index, index + 1)}
          aria-label={t('ui.ec.productMediaMoveDown')}
        >
          {t('ui.ec.productMediaMoveDown')}
        </AdminButton>
        <AdminButton
          type='button'
          variant='secondary'
          disabled={disabled}
          onClick={onRemove}
        >
          {t('ui.datePicker.clear')}
        </AdminButton>
      </div>
    </li>
  );
}

/**
 * 配列内の要素を移動する
 *
 * @param items 元配列
 * @param from 移動元
 * @param to 移動先
 */
function moveMediaItem(
  items: EcProductMediaItem[],
  from: number,
  to: number,
): EcProductMediaItem[] {
  if (to < 0 || to >= items.length || from === to) {
    return items;
  }
  const next = [...items];
  const [removed] = next.splice(from, 1);
  if (removed === undefined) {
    return items;
  }
  next.splice(to, 0, removed);
  return next;
}
