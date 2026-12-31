'use client';

import { useAdminBasePath } from '@/components/admin/AdminBasePathProvider';
import { adminHref } from '@/lib/adminPath';
import { useMemo } from 'react';

/**
 * 管理画面内リンク用（Provider のベースパスを反映）
 *
 */
export function useAdminHref(): (path: string) => string {
  const base = useAdminBasePath();
  return useMemo(() => (path: string) => adminHref(path, base), [base]);
}
