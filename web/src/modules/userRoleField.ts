import type { UserFormState } from '@/hooks/useUsersPageState';
import type { ModuleKey } from '@/modules/keys';
import type { ComponentType } from 'react';

/** ユーザー編集フォームの 1 項目更新 */
export type UserRoleFormSetter = <K extends keyof UserFormState>(
  key: K,
  v: UserFormState[K],
) => void;

/** モジュールが差し込むロール欄の props */
export type UserRoleFieldProps = {
  form: UserFormState;
  set: UserRoleFormSetter;
  fieldErrors: Record<string, string>;
  editable: boolean;
  allowCustomerRole: boolean;
};

/**
 * 有効モジュールがユーザー作成・編集のロール欄を差し替える契約
 *
 * 本体はモジュール名を知らない。registry が enabled で選ぶ
 */
export type UserRoleFieldExtension = {
  key: ModuleKey;
  Field: ComponentType<UserRoleFieldProps>;
};
