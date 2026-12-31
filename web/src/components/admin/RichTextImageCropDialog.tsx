import { useAdminI18n } from '@/hooks/useAdminI18n';
import { useModalA11y } from '@/hooks/useModalA11y';
import { getCroppedImageFile } from '@/lib/richTextCropImage';
import { useEffect, useId, useState, type RefObject } from 'react';
import Cropper, { type Area } from 'react-easy-crop';

/** crop プレビューとズーム */
function CropEditor({
  imageSrc,
  crop,
  zoom,
  onCropChange,
  onZoomChange,
  onCropComplete,
}: {
  imageSrc: string;
  crop: { x: number; y: number };
  zoom: number;
  onCropChange: (crop: { x: number; y: number }) => void;
  onZoomChange: (zoom: number) => void;
  onCropComplete: (pixels: Area) => void;
}) {
  const { t } = useAdminI18n();

  return (
    <>
      <div className='relative mt-4 h-64 w-full overflow-hidden rounded bg-slate-900'>
        <Cropper
          image={imageSrc}
          crop={crop}
          zoom={zoom}
          aspect={undefined}
          onCropChange={onCropChange}
          onZoomChange={onZoomChange}
          onCropComplete={(_, pixels) => onCropComplete(pixels)}
        />
      </div>
      <label className='mt-4 block text-sm text-slate-600'>
        {t('ui.richText.cropZoom')}
        <input
          type='range'
          min={1}
          max={3}
          step={0.1}
          value={zoom}
          onChange={(e) => onZoomChange(Number(e.target.value))}
          className='mt-1 w-full'
        />
      </label>
    </>
  );
}

/** crop 確定ボタン */
function CropConfirmButton({
  cancelRef,
  busy,
  disabled,
  onCancel,
  onConfirm,
}: {
  cancelRef: RefObject<HTMLButtonElement | null>;
  busy: boolean;
  disabled: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const { t } = useAdminI18n();

  return (
    <div className='mt-6 flex justify-end gap-2'>
      <button
        ref={cancelRef}
        type='button'
        disabled={busy}
        onClick={onCancel}
        className='rounded border px-4 py-2 text-sm disabled:opacity-50'
      >
        {t('ui.richText.cropCancel')}
      </button>
      <button
        type='button'
        disabled={busy || disabled}
        onClick={onConfirm}
        className='rounded bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700 disabled:opacity-50'
      >
        {busy ? t('ui.confirm.processing') : t('ui.richText.cropConfirm')}
      </button>
    </div>
  );
}

/** 画像 crop ダイアログ（upload 前） */
export function RichTextImageCropDialog({
  open,
  imageSrc,
  fileName,
  mimeType,
  busy,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  imageSrc: string | null;
  fileName: string;
  mimeType: string;
  busy: boolean;
  onConfirm: (file: File) => void;
  onCancel: () => void;
}) {
  const { t } = useAdminI18n();
  const titleId = useId();
  const cancelRef = useModalA11y(open, onCancel, busy);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setCrop({ x: 0, y: 0 });
      setZoom(1);
      setCroppedAreaPixels(null);
      setError(null);
    }
  }, [open, imageSrc]);

  if (!open || !imageSrc) {
    return null;
  }

  return (
    <div
      className='fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4'
      role='presentation'
      onClick={busy ? undefined : onCancel}
    >
      <div
        role='dialog'
        aria-modal='true'
        aria-labelledby={titleId}
        className='flex w-full max-w-lg flex-col rounded-lg bg-white p-6 shadow-lg'
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id={titleId} className='text-lg font-bold'>
          {t('ui.richText.cropTitle')}
        </h2>
        <CropEditor
          imageSrc={imageSrc}
          crop={crop}
          zoom={zoom}
          onCropChange={setCrop}
          onZoomChange={setZoom}
          onCropComplete={setCroppedAreaPixels}
        />
        {error ? (
          <p className='mt-2 text-sm text-red-600' role='alert'>
            {error}
          </p>
        ) : null}
        <CropConfirmButton
          cancelRef={cancelRef}
          busy={busy}
          disabled={!croppedAreaPixels}
          onCancel={onCancel}
          onConfirm={() => {
            if (!croppedAreaPixels) {
              return;
            }
            setError(null);
            void getCroppedImageFile(
              imageSrc,
              croppedAreaPixels,
              fileName,
              mimeType,
            )
              .then(onConfirm)
              .catch(() => setError(t('ui.errors.saveFailed')));
          }}
        />
      </div>
    </div>
  );
}
