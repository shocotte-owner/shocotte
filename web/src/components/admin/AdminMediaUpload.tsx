import { AdminAlertBanner } from '@/components/admin/AdminAlertBanner';
import { MediaDuplicateDialog } from '@/components/admin/MediaDuplicateDialog';
import { AdminFieldError } from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { getApiErrorState } from '@/hooks/useAdminList';
import { useAdminMediaUpload } from '@/hooks/useAdminMediaUpload';
import { useAdminMediaUploadPolicy } from '@/hooks/useAdminMediaUploadPolicy';
import { mediaAcceptFromPolicy } from '@/lib/adminMediaUploadPolicy';
import { formAlertBanner } from '@/lib/formAlertBanner';
import { getMediaUploadFieldError } from '@/lib/getMediaUploadFieldError';
import { useCallback, useMemo } from 'react';

/** メディア一覧のアップロード UI（複数可・1 枚ずつ送信してプロキシ上限を避ける） */
export function AdminMediaUpload({
  onUploaded,
}: {
  onUploaded: () => Promise<void>;
}) {
  const { t } = useAdminI18n();
  const { policy, policyError } = useAdminMediaUploadPolicy();
  const parseError = useCallback(
    (err: unknown) => getApiErrorState(err, t),
    [t],
  );
  const {
    uploading,
    progressLabel,
    banner,
    fieldErrors,
    conflict,
    dialogBusy,
    inputRef,
    onSelect,
    resolveOverwrite,
    resolveSaveAsNew,
    cancelDuplicate,
  } = useAdminMediaUpload(onUploaded, t, parseError);

  const accept = useMemo(
    () =>
      policy && policy.allowedMimes.length > 0
        ? mediaAcceptFromPolicy(policy.allowedMimes)
        : 'image/*',
    [policy],
  );

  const alertBanner = formAlertBanner(banner, fieldErrors);
  const filesError = getMediaUploadFieldError(fieldErrors);
  const policyBanner =
    policyError !== null ? t('ui.media.uploadPolicyLoadFailed') : null;
  const displayBanner = alertBanner ?? policyBanner;

  return (
    <>
      {displayBanner ? (
        <AdminAlertBanner tone='error' message={displayBanner} />
      ) : null}
      <div>
        <label className='cursor-pointer'>
          <span className='inline-flex items-center justify-center rounded border border-slate-400 bg-slate-200 px-4 py-2 text-sm font-semibold hover:bg-slate-300'>
            {uploading
              ? (progressLabel ?? t('ui.common.uploading'))
              : t('ui.common.upload')}
          </span>
          <input
            ref={inputRef}
            type='file'
            accept={accept}
            multiple
            onChange={onSelect}
            disabled={uploading || conflict !== null}
            className='hidden'
            aria-invalid={filesError ? true : undefined}
            data-testid='media-upload-input'
          />
        </label>
        {uploading && progressLabel ? (
          <p className='mt-1 text-xs text-slate-600' role='status'>
            {progressLabel}
          </p>
        ) : null}
        <AdminFieldError message={filesError} />
      </div>
      <MediaDuplicateDialog
        conflict={conflict}
        busy={dialogBusy}
        onOverwrite={resolveOverwrite}
        onSaveAsNew={resolveSaveAsNew}
        onCancel={cancelDuplicate}
      />
    </>
  );
}
