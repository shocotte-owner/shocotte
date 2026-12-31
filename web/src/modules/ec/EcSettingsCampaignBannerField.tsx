import type { MediaItemRow } from '@/components/admin/AdminMediaGrid';
import { MediaPickerModal } from '@/components/admin/MediaPickerModal';
import {
  AdminButton,
  AdminFieldError,
  AdminInput,
  AdminLabel,
} from '@/components/admin/ui';
import { useContentEditLocale } from '@/hooks/useContentEditLocale';
import { adminMediaPublicUrl } from '@/lib/adminMediaHelpers';
import type { EcSettings } from '@/modules/ec/types';
import { useState } from 'react';

/** バナーの文言と画像 */
export function EcSettingsCampaignBannerField({
  form,
  busy,
  independentDisabled,
  fieldErrors,
  onPatch,
  t,
}: {
  form: EcSettings;
  busy: boolean;
  independentDisabled: boolean;
  fieldErrors: Record<string, string>;
  onPatch: <K extends keyof EcSettings>(key: K, value: EcSettings[K]) => void;
  t: (key: string) => string;
}) {
  const { editLocale } = useContentEditLocale();
  const [pickerOpen, setPickerOpen] = useState(false);
  const preview =
    form.campaignBannerMediaPath !== null && form.campaignBannerMediaPath !== ''
      ? adminMediaPublicUrl(form.campaignBannerMediaPath)
      : null;

  /** 選んだ画像をバナーにする */
  function selectImage(item: MediaItemRow) {
    onPatch('campaignBannerMediaId', item.id);
    onPatch('campaignBannerMediaPath', item.path);
    setPickerOpen(false);
  }

  return (
    <div className='space-y-4'>
      <div>
        <AdminLabel htmlFor='ec-campaign-banner-text'>
          {t('ui.ec.campaignBannerText')}
        </AdminLabel>
        <AdminInput
          id='ec-campaign-banner-text'
          value={form.campaignBannerText[editLocale] ?? ''}
          maxLength={200}
          onChange={(e) =>
            onPatch('campaignBannerText', {
              ...form.campaignBannerText,
              [editLocale]: e.target.value,
            })
          }
          disabled={busy}
          className='mt-2'
          error={fieldErrors.campaignBannerText}
        />
        <AdminFieldError message={fieldErrors.campaignBannerText} />
      </div>
      <div>
        <AdminLabel>{t('ui.ec.campaignBannerImage')}</AdminLabel>
        <div className='mt-2 flex flex-col gap-3 sm:flex-row sm:items-start'>
          {preview ? (
            // eslint-disable-next-line @next/next/no-img-element -- 管理プレビュー
            <img
              src={preview}
              alt=''
              className='h-24 w-40 rounded object-contain'
            />
          ) : null}
          <div className='flex gap-2'>
            <AdminButton
              type='button'
              disabled={independentDisabled}
              onClick={() => setPickerOpen(true)}
            >
              {t('ui.ec.campaignBannerChoose')}
            </AdminButton>
            <AdminButton
              type='button'
              disabled={independentDisabled || preview === null}
              onClick={() => {
                onPatch('campaignBannerMediaId', null);
                onPatch('campaignBannerMediaPath', null);
              }}
            >
              {t('ui.ec.campaignBannerClear')}
            </AdminButton>
          </div>
        </div>
        <AdminFieldError message={fieldErrors.campaignBannerMediaId} />
      </div>
      <MediaPickerModal
        open={pickerOpen}
        mimePrefix='image/'
        onClose={() => setPickerOpen(false)}
        onSelect={selectImage}
      />
    </div>
  );
}
