import type { MediaUploadPolicyWire } from '@/lib/adminMediaUploadPolicy';
import { apiGet } from '@/lib/browserClient';
import { useEffect, useState } from 'react';

/** メディア upload 許可 MIME / 上限（サーバ config と同値） */
export function useAdminMediaUploadPolicy() {
  const [policy, setPolicy] = useState<MediaUploadPolicyWire | null>(null);
  const [policyError, setPolicyError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    void apiGet<MediaUploadPolicyWire>('/admin/media/upload-policy')
      .then((data) => {
        if (!cancelled) {
          setPolicy(data);
          setPolicyError(null);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setPolicy(null);
          setPolicyError('policy');
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return { policy, policyError };
}
