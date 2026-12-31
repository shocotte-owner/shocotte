import { useAdminI18n } from '@/hooks/useAdminI18n';
import { getApiErrorState } from '@/hooks/useAdminList';
import { storeAdminFlash } from '@/lib/adminFlash';
import { clearFormFieldError } from '@/lib/clearFormFieldError';
import type { EnabledModulesResponse } from '@/lib/modules';
import type { RoleSlug } from '@/lib/types';
import type { UserRoleFieldExtension } from '@/modules/userRoleField';
import { resolveUserRoleFieldExtension } from '@/modules/userRoleRegistry';
import React, { useEffect, useState } from 'react';
import { match } from 'ts-pattern';

/** ユーザー一覧の 1 行 */
export interface UserRow {
  id: number;
  name: string | null;
  email: string;
  role: RoleSlug;
  /** 割当 roles.id */
  roleId?: number | null;
  /** カスタム割当の表示名（builtin 時は無い） */
  roleName?: string | null;
  loginDisabled?: boolean;
  isSuperuser?: boolean;
  emailVerifiedAt?: string | null;
  deletedAt?: string | null;
}

/** ユーザー編集フォームの状態 */
export interface UserFormState {
  id?: number;
  name: string;
  email: string;
  password: string;
  passwordConfirmation: string;
  changePassword: boolean;
  /** 一覧遷移・表示用の RoleSlug（API 送信は roleId） */
  role: RoleSlug;
  /** 送信する roles.id */
  roleId: number | null;
  loginDisabled: boolean;
}

export const EMPTY_USER_FORM: UserFormState = {
  name: '',
  email: '',
  password: '',
  passwordConfirmation: '',
  changePassword: false,
  role: 'editor',
  roleId: null,
  loginDisabled: false,
};

/** ロールに応じたユーザー一覧パス */
export type UsersListPath = '/admin/users/backend' | '/admin/users/customers';

/** ロールに応じたユーザー一覧パスを返す */
export function usersListPathForRole(role: RoleSlug): UsersListPath {
  return role === 'customer'
    ? '/admin/users/customers'
    : '/admin/users/backend';
}

/** ユーザー更新 API の body を組み立てる */
function buildUserUpdateBody(
  form: UserFormState,
): Record<string, string | boolean | number> {
  if (form.roleId == null) {
    throw new Error('roleId is required');
  }

  const base = {
    name: form.name,
    email: form.email,
    roleId: form.roleId,
    loginDisabled: form.loginDisabled,
  };

  return match(form.changePassword)
    .with(true, () => ({
      ...base,
      changePassword: true,
      password: form.password,
      passwordConfirmation: form.passwordConfirmation,
    }))
    .otherwise(() => base);
}

/** 本体ユーザー作成・更新の結果 */
type UserFormSubmitOk = {
  ok: true;
  userId: number;
  form: UserFormState;
};

/** ユーザー作成・更新 API を呼び出す（body に roleId を載せる） */
async function submitUserForm(
  form: UserFormState,
  t: (key: string) => string,
): Promise<
  | UserFormSubmitOk
  | { ok: false; banner: string; fieldErrors: Record<string, string> }
> {
  const { apiMutate } = await import('@/lib/browserClient');

  if (form.roleId == null) {
    return {
      ok: false,
      banner: t('ui.errors.processFailed'),
      fieldErrors: { roleId: t('ui.errors.processFailed') },
    };
  }

  try {
    const result = await match(form.id)
      .with(undefined, async () => {
        const created = await apiMutate<UserRow>('POST', '/admin/users', {
          name: form.name,
          email: form.email,
          password: form.password,
          roleId: form.roleId,
        });
        if (created === null || typeof created.id !== 'number') {
          throw new Error(t('ui.errors.processFailed'));
        }

        return { userId: created.id, form: { ...form, id: created.id } };
      })
      .otherwise(async (id) => {
        await apiMutate('PUT', `/admin/users/${id}`, buildUserUpdateBody(form));

        return { userId: id, form };
      });

    return { ok: true, ...result };
  } catch (err) {
    const parsed = getApiErrorState(err, t);
    return {
      ok: false,
      banner: parsed.banner,
      fieldErrors: parsed.fieldErrors,
    };
  }
}

/** ユーザー作成・編集フォーム */
export function useUserEditorForm(
  options: {
    initialForm?: UserFormState;
  } = {},
) {
  const { t } = useAdminI18n();
  const [form, setForm] = useState<UserFormState>(
    options.initialForm ?? EMPTY_USER_FORM,
  );
  const [banner, setBanner] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [roleFieldExtension, setRoleFieldExtension] = useState<
    UserRoleFieldExtension | null | undefined
  >(undefined);

  useEffect(() => {
    let cancelled = false;

    /** 有効モジュールからロール欄拡張を解決する */
    async function loadExtension() {
      try {
        const { apiGet } = await import('@/lib/browserClient');
        const data = await apiGet<EnabledModulesResponse>('/public/modules');
        if (cancelled) {
          return;
        }

        setRoleFieldExtension(
          resolveUserRoleFieldExtension(data.modules ?? []),
        );
      } catch {
        if (!cancelled) {
          setRoleFieldExtension(null);
        }
      }
    }

    void loadExtension();

    return () => {
      cancelled = true;
    };
  }, []);

  /** フォーム値の 1 項目を更新（対応フィールドエラーも消す） */
  function set<K extends keyof UserFormState>(key: K, v: UserFormState[K]) {
    setForm((prev) => ({ ...prev, [key]: v }));
    clearFormFieldError(setFieldErrors, setBanner, String(key));
  }

  /** ユーザー作成・更新を送信（成功時は保存内容、失敗時は null） */
  async function submit(e: React.SubmitEvent): Promise<UserFormState | null> {
    e.preventDefault();
    if (roleFieldExtension === undefined) {
      return null;
    }

    setSaving(true);
    setBanner(null);
    setFieldErrors({});
    const result = await submitUserForm(form, t);
    if (!result.ok) {
      setBanner(result.banner);
      setFieldErrors(result.fieldErrors);
      setSaving(false);
      return null;
    }

    storeAdminFlash(form.id ? t('ui.flash.saved') : t('ui.flash.added'));
    const savedForm = result.form;
    if (!form.id) {
      setForm(EMPTY_USER_FORM);
    }
    setSaving(false);
    return savedForm;
  }

  return {
    form,
    set,
    banner,
    fieldErrors,
    saving,
    submit,
    roleFieldExtension,
  };
}
