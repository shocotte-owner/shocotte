import type { Ability } from '@/lib/types';
import { createContext, useContext, type ReactNode } from 'react';

const AdminAbilitiesContext = createContext<readonly Ability[]>([]);

/** 管理パネルの ability 一覧を子へ渡す */
export function AdminAbilitiesProvider({
  abilities,
  children,
}: {
  abilities: readonly Ability[];
  children: ReactNode;
}) {
  return (
    <AdminAbilitiesContext.Provider value={abilities}>
      {children}
    </AdminAbilitiesContext.Provider>
  );
}

/** 管理パネルの ability 一覧 */
export function useAdminAbilities(): readonly Ability[] {
  return useContext(AdminAbilitiesContext);
}
