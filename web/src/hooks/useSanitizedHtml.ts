import { sanitizeHtml } from '@/lib/html/sanitize.client';
import { useEffect, useState } from 'react';

/** リッチテキスト HTML をサニタイズして表示用に返す */
export function useSanitizedHtml(html: string | null | undefined): string {
  const [safe, setSafe] = useState('');

  useEffect(() => {
    let cancelled = false;
    void sanitizeHtml(html).then((result) => {
      if (!cancelled) {
        setSafe(result);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [html]);

  return safe;
}
