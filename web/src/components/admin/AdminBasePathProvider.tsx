'use client';

import {
  DEFAULT_ADMIN_BASE_PATH,
  setAdminBasePathCache,
} from '@/lib/adminPath';
import React, { createContext, useContext, useMemo } from 'react';

const AdminBasePathContext = createContext<string>(DEFAULT_ADMIN_BASE_PATH);

/**
 * 管理ベースパスを子へ渡す
 */
export function AdminBasePathProvider({
  basePath,
  children,
}: {
  basePath: string;
  children: React.ReactNode;
}) {
  const value = useMemo(() => {
    setAdminBasePathCache(basePath);
    return basePath;
  }, [basePath]);

  return (
    <AdminBasePathContext.Provider value={value}>
      {children}
    </AdminBasePathContext.Provider>
  );
}

/** 現在の管理ベースパス（Provider 外は既定 admin） */
export function useAdminBasePath(): string {
  return useContext(AdminBasePathContext);
}
