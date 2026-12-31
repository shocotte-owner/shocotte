import { useAdminAuthUser } from '@/components/admin/AdminAuthUserProvider';
import { AdminTwoFactorResetPanel } from '@/components/admin/AdminTwoFactorResetPanel';
import { UserEditorForm } from '@/components/admin/UserEditorForm';
import { UsersSubNav } from '@/components/admin/UsersSubNav';
import { AdminPageSection } from '@/components/admin/ui';
import { useAdminHref } from '@/hooks/useAdminHref';
import { useAdminListBackHref } from '@/hooks/useAdminListBackHref';
import {
  useUserEditorForm,
  usersListPathForRole,
  type UserRow,
} from '@/hooks/useUsersPageState';
import { useRouter } from 'next/navigation';

/** 対象ユーザーのロールを編集 UI で変えられるか */
function isRoleEditable(user: UserRow): boolean {
  if (user.role === 'customer') {
    return false;
  }

  return user.isSuperuser !== true;
}

/** ログイン不可フラグを編集 UI で変えられるか */
function canEditLoginDisabled(
  actor: {
    isSuperuser?: boolean;
  },
  user: UserRow,
): boolean {
  if (user.isSuperuser === true) {
    return false;
  }

  if (user.role === 'admin') {
    return actor.isSuperuser === true;
  }

  return true;
}

/** ロード済みユーザーの編集フォーム */
export function UserEditClient({ user }: { user: UserRow }) {
  const router = useRouter();
  const toAdminHref = useAdminHref();
  const actor = useAdminAuthUser();
  const initialListPath = usersListPathForRole(user.role);
  const backHref = useAdminListBackHref(initialListPath);
  const profileLocked = user.isSuperuser === true && actor.id !== user.id;
  const roleEditable = isRoleEditable(user);
  const passwordEditable = user.isSuperuser !== true || actor.id === user.id;

  const editor = useUserEditorForm({
    initialForm: {
      id: user.id,
      name: user.name ?? '',
      email: user.email,
      password: '',
      passwordConfirmation: '',
      changePassword: false,
      role: user.role,
      roleId: user.roleId ?? null,
      loginDisabled: user.loginDisabled === true,
    },
  });

  /** 更新を送信し、成功時はロールに応じた一覧へ遷移 */
  async function handleSubmit(e: React.SubmitEvent) {
    const saved = await editor.submit(e);
    if (saved) {
      router.push(toAdminHref(usersListPathForRole(saved.role)));
    }
  }

  return (
    <div className='space-y-6'>
      <UsersSubNav activeListHref={initialListPath} />
      <AdminPageSection>
        <UserEditorForm
          form={editor.form}
          set={editor.set}
          banner={editor.banner}
          fieldErrors={editor.fieldErrors}
          saving={editor.saving}
          onSubmit={handleSubmit}
          onCancel={() => router.push(toAdminHref(backHref))}
          roleEditable={roleEditable}
          allowCustomerRole={false}
          passwordEditable={passwordEditable}
          canEditLoginDisabled={canEditLoginDisabled(actor, user)}
          profileLocked={profileLocked}
          roleFieldExtension={editor.roleFieldExtension}
        />
      </AdminPageSection>
      <AdminTwoFactorResetPanel key={user.id} userId={user.id} />
    </div>
  );
}
