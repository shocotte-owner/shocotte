import type { MediaDuplicateConflict } from '@/lib/adminMediaUpload';
import type { UploadQueue } from '@/lib/adminMediaUploadQueue';
import { useRef, useState } from 'react';

/** メディア upload UI の state */
export function useAdminMediaUploadState() {
  const [uploading, setUploading] = useState(false);
  const [progressLabel, setProgressLabel] = useState<string | null>(null);
  const [banner, setBanner] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [queue, setQueue] = useState<UploadQueue | null>(null);
  const [conflict, setConflict] = useState<MediaDuplicateConflict | null>(null);
  const [dialogBusy, setDialogBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  return {
    uploading,
    setUploading,
    progressLabel,
    setProgressLabel,
    banner,
    setBanner,
    fieldErrors,
    setFieldErrors,
    queue,
    setQueue,
    conflict,
    setConflict,
    dialogBusy,
    setDialogBusy,
    inputRef,
  };
}

/** useAdminMediaUploadState の戻り値型 */
export type AdminMediaUploadState = ReturnType<typeof useAdminMediaUploadState>;
