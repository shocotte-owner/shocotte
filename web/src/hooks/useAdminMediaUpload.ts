import { createAdminMediaUploadActions } from '@/hooks/createAdminMediaUploadActions';
import { useAdminMediaUploadState } from '@/hooks/useAdminMediaUploadState';
import { useMemo } from 'react';

/** メディア一覧 upload の状態とハンドラ */
export function useAdminMediaUpload(
  onUploaded: () => Promise<void>,
  t: (key: string, params?: Record<string, string>) => string,
  parseError: (err: unknown) => {
    banner: string;
    fieldErrors: Record<string, string>;
  },
) {
  const state = useAdminMediaUploadState();
  const actions = useMemo(
    () =>
      createAdminMediaUploadActions({ ...state, onUploaded, t, parseError }),
    [state, onUploaded, t, parseError],
  );

  return {
    uploading: state.uploading,
    progressLabel: state.progressLabel,
    banner: state.banner,
    fieldErrors: state.fieldErrors,
    conflict: state.conflict,
    dialogBusy: state.dialogBusy,
    inputRef: state.inputRef,
    ...actions,
  };
}
