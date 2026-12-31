import type { AuthUser } from '@/lib/types';
import { createContext, useContext, type ReactNode } from 'react';

const AdminAuthUserContext = createContext<AuthUser | null>(null);

/** 管理パネルの認証ユーザーを子へ渡す */
export function AdminAuthUserProvider({
  user,
  children,
}: {
  user: AuthUser;
  children: ReactNode;
}) {
  return (
    <AdminAuthUserContext.Provider value={user}>
      {children}
    </AdminAuthUserContext.Provider>
  );
}

/** 管理パネルの認証ユーザー */
export function useAdminAuthUser(): AuthUser {
  const user = useContext(AdminAuthUserContext);
  if (user === null) {
    throw new Error(
      'useAdminAuthUser must be used within AdminAuthUserProvider',
    );
  }

  return user;
}
