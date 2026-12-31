import type { MediaItemRow } from '@/components/admin/AdminMediaGrid';
import { MediaPickerModal } from '@/components/admin/MediaPickerModal';
import {
  AdminButton,
  AdminFieldError,
  AdminInput,
  AdminLabel,
} from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import {
  adminMediaPublicUrl,
  isAdminMediaImage,
} from '@/lib/adminMediaHelpers';
import { useState } from 'react';
import type { PageFormSet, PageFormValues } from './pageFormTypes';

/**
 * 通常固定のヒーロー画像と CTA
 */
export function NormalStaticHeroCtaFields({
  values,
  set,
  fieldErrors,
}: {
  values: PageFormValues;
  set: PageFormSet;
  fieldErrors: Record<string, string>;
}) {
  const { t } = useAdminI18n();
  const [pickerOpen, setPickerOpen] = useState(false);

  if (values.pageType !== 'normal') {
    return null;
  }

  const previewUrl =
    values.heroMediaPath.trim() !== ''
      ? adminMediaPublicUrl(values.heroMediaPath)
      : null;

  return (
    <div className='space-y-4'>
      <div>
        <AdminLabel>{t('ui.common.heroMedia')}</AdminLabel>
        <div className='mt-2 flex flex-col gap-3 sm:flex-row sm:items-start'>
          {previewUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- 管理プレビュー
            <img
              src={previewUrl}
              alt=''
              className='h-24 w-auto max-w-full rounded border border-slate-200 object-cover'
            />
          ) : null}
          <div className='flex flex-wrap gap-2'>
            <AdminButton
              type='button'
              variant='secondary'
              onClick={() => setPickerOpen(true)}
            >
              {t('ui.mediaPicker.title')}
            </AdminButton>
            {values.heroMediaId !== null ? (
              <AdminButton
                type='button'
                variant='secondary'
                onClick={() => {
                  set('heroMediaId', null);
                  set('heroMediaPath', '');
                }}
              >
                {t('ui.datePicker.clear')}
              </AdminButton>
            ) : null}
          </div>
        </div>
        <AdminFieldError message={fieldErrors.heroMediaId} />
      </div>

      <div>
        <AdminLabel htmlFor='page-cta-label'>
          {t('ui.common.ctaLabel')}
        </AdminLabel>
        <AdminInput
          id='page-cta-label'
          value={values.ctaLabel}
          onChange={(e) => set('ctaLabel', e.target.value)}
          className='mt-2'
          error={fieldErrors.ctaLabel}
        />
        <AdminFieldError message={fieldErrors.ctaLabel} />
      </div>

      <div>
        <AdminLabel htmlFor='page-cta-href'>
          {t('ui.common.ctaHref')}
        </AdminLabel>
        <AdminInput
          id='page-cta-href'
          value={values.ctaHref}
          onChange={(e) => set('ctaHref', e.target.value)}
          className='mt-2'
          error={fieldErrors.ctaHref}
        />
        <AdminFieldError message={fieldErrors.ctaHref} />
      </div>

      <MediaPickerModal
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onSelect={(item: MediaItemRow) => {
          if (!isAdminMediaImage(item.mimeType)) {
            return;
          }
          set('heroMediaId', item.id);
          set('heroMediaPath', item.path);
          setPickerOpen(false);
        }}
      />
    </div>
  );
}
