'use client';

import {
  fetchPublishedPageOptions,
  type PublishedPageOption,
} from '@/lib/adminPublishedPages';
import { useEffect, useState } from 'react';

/**
 * 公開済み固定ページの選択肢を読み込む
 */
export function usePublishedPageOptions(): PublishedPageOption[] {
  const [pages, setPages] = useState<PublishedPageOption[]>([]);

  useEffect(() => {
    let cancelled = false;

    void fetchPublishedPageOptions()
      .then((options) => {
        if (!cancelled) {
          setPages(options);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setPages([]);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return pages;
}
