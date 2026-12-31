import { AdminSelect } from '@/components/admin/ui';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { getApiErrorState } from '@/hooks/useAdminList';
import type { UserFormState } from '@/hooks/useUsersPageState';
import { translateAdminEnum } from '@/lib/adminI18nHelpers';
import { apiGet } from '@/lib/browserClient';
import type { RoleSlug } from '@/lib/types';
import type { UserRoleFormSetter } from '@/modules/userRoleField';
import { useEffect, useState } from 'react';
import { match } from 'ts-pattern';

/** ユーザー作成・編集のロール候補（本体 API） */
export type AssignableRoleOption = {
  id: number;
  slug: string;
  name: string;
  canAccessBackend: boolean;
  isBuiltin: boolean;
};

/** 会員から管理権限への昇格か */
function needsPromoteWarning(
  from: RoleSlug,
  to: RoleSlug,
  allowCustomerRole: boolean,
): boolean {
  if (!allowCustomerRole) {
    return false;
  }

  return from === 'customer' && (to === 'admin' || to === 'editor');
}

/** 変更不可時の説明キー */
function immutableHintKey(role: RoleSlug): string {
  return match(role)
    .with('customer', () => 'ui.users.memberRoleImmutable')
    .otherwise(() => 'ui.users.adminRoleImmutable');
}

/** slug から互換 RoleSlug を決める（カスタムは editor） */
function roleSlugForAssignable(slug: string): RoleSlug {
  return match(slug)
    .with('admin', () => 'admin' as const)
    .with('editor', () => 'editor' as const)
    .with('customer', () => 'customer' as const)
    .otherwise(() => 'editor' as const);
}

/** 候補選択をフォームへ反映する */
function applyAssignableSelection(
  set: UserRoleFormSetter,
  roles: readonly AssignableRoleOption[],
  roleId: number,
): void {
  const selected = roles.find((role) => role.id === roleId);
  if (selected === undefined) {
    return;
  }

  set('roleId', selected.id);
  set('role', roleSlugForAssignable(selected.slug));
}

/** 作成時の初期候補 */
function defaultAssignableRole(
  roles: readonly AssignableRoleOption[],
  role: RoleSlug,
): AssignableRoleOption | undefined {
  return (
    roles.find((item) => item.slug === role) ??
    roles.find((item) => item.slug === 'editor')
  );
}

/** セレクトの value */
function selectValue(
  form: { role: RoleSlug; roleId: number | null },
  roles: readonly AssignableRoleOption[],
): string {
  if (form.roleId != null) {
    return String(form.roleId);
  }

  const bySlug = roles.find((role) => role.slug === form.role);

  return bySlug !== undefined ? String(bySlug.id) : '';
}

/** 変更不可時の表示 */
function AssignableUserRoleReadonly({
  label,
  role,
}: {
  label: string;
  role: RoleSlug;
}) {
  const { t } = useAdminI18n();

  return (
    <div className='rounded border border-slate-200 bg-slate-50 px-3 py-2'>
      <p className='text-xs text-slate-500'>{t('ui.common.role')}</p>
      <p className='text-sm font-medium text-slate-900'>{label}</p>
      <p className='mt-1 text-xs text-slate-500'>{t(immutableHintKey(role))}</p>
    </div>
  );
}

/** 編集可能なセレクトと昇格確認 */
function AssignableUserRoleSelect({
  form,
  set,
  fieldErrors,
  roles,
  allowCustomerRole,
}: {
  form: UserFormState;
  set: UserRoleFormSetter;
  fieldErrors: Record<string, string>;
  roles: readonly AssignableRoleOption[];
  allowCustomerRole: boolean;
}) {
  const { t } = useAdminI18n();
  const [pendingPromote, setPendingPromote] = useState<{
    role: RoleSlug;
    roleId: number;
  } | null>(null);

  /** セレクト変更。会員→管理は確認を挟む */
  function handleSelectChange(raw: string): void {
    const roleId = Number(raw);
    if (!Number.isFinite(roleId)) {
      return;
    }

    const selected = roles.find((role) => role.id === roleId);
    if (selected === undefined) {
      return;
    }

    const nextRole = roleSlugForAssignable(selected.slug);
    if (needsPromoteWarning(form.role, nextRole, allowCustomerRole)) {
      setPendingPromote({ role: nextRole, roleId });
      return;
    }

    applyAssignableSelection(set, roles, roleId);
  }

  return (
    <>
      <AdminSelect
        value={selectValue(form, roles)}
        onChange={(e) => handleSelectChange(e.target.value)}
        error={fieldErrors.roleId ?? fieldErrors.role}
      >
        {roles.map((role) => (
          <option key={role.id} value={String(role.id)}>
            {role.isBuiltin
              ? translateAdminEnum(t, 'roles', role.slug)
              : role.name}
          </option>
        ))}
      </AdminSelect>
      {fieldErrors.roleId ? (
        <p className='text-sm text-red-600'>{fieldErrors.roleId}</p>
      ) : null}
      {fieldErrors.role && !fieldErrors.roleId ? (
        <p className='text-sm text-red-600'>{fieldErrors.role}</p>
      ) : null}
      <ConfirmDialog
        open={pendingPromote !== null}
        title={t('ui.users.promoteToAdminConfirmTitle')}
        message={t('ui.users.promoteToAdminConfirmMessage')}
        confirmLabel={t('ui.users.promoteToAdminConfirm')}
        cancelLabel={t('ui.common.cancel')}
        busyLabel={t('ui.common.processing')}
        tone='danger'
        onConfirm={() => {
          if (pendingPromote !== null) {
            applyAssignableSelection(set, roles, pendingPromote.roleId);
          }
          setPendingPromote(null);
        }}
        onCancel={() => setPendingPromote(null)}
      />
    </>
  );
}

/** ユーザー作成・編集のロール欄（候補は /admin/users/assignable-roles） */
export function AssignableUserRoleField({
  form,
  set,
  fieldErrors,
  editable,
  allowCustomerRole,
}: {
  form: UserFormState;
  set: UserRoleFormSetter;
  fieldErrors: Record<string, string>;
  editable: boolean;
  allowCustomerRole: boolean;
}) {
  const { t } = useAdminI18n();
  const [roles, setRoles] = useState<AssignableRoleOption[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      try {
        const query = allowCustomerRole ? '?includeCustomer=1' : '';
        const loaded = await apiGet<AssignableRoleOption[]>(
          `/admin/users/assignable-roles${query}`,
        );
        if (cancelled) {
          return;
        }

        setRoles(loaded);
        if (form.roleId == null) {
          const fallback = defaultAssignableRole(loaded, form.role);
          if (fallback !== undefined) {
            set('roleId', fallback.id);
            set('role', roleSlugForAssignable(fallback.slug));
          }
        }
        setLoadError(null);
      } catch (err) {
        if (!cancelled) {
          setLoadError(getApiErrorState(err, t).banner);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
    // 初回と user id / 会員可否だけ。set / form.role を依存にすると選択が戻る
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentional mount/id load
  }, [form.id, allowCustomerRole, t]);

  if (!editable) {
    const label =
      roles.find((role) => role.id === form.roleId)?.name ??
      translateAdminEnum(t, 'roles', form.role);

    return <AssignableUserRoleReadonly label={label} role={form.role} />;
  }

  if (loading) {
    return <p className='text-sm text-slate-500'>{t('ui.common.loading')}</p>;
  }

  if (loadError !== null) {
    return <p className='text-sm text-red-600'>{loadError}</p>;
  }

  return (
    <AssignableUserRoleSelect
      form={form}
      set={set}
      fieldErrors={fieldErrors}
      roles={roles}
      allowCustomerRole={allowCustomerRole}
    />
  );
}
