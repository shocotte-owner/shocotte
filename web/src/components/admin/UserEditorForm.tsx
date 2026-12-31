import { AdminFormAlerts } from '@/components/admin/AdminFormAlerts';
import { AssignableUserRoleField } from '@/components/admin/AssignableUserRoleField';
import { AdminButton, AdminInput, AdminPanel } from '@/components/admin/ui';
import {
  UserCreatePasswordField,
  UserEditPasswordFields,
} from '@/components/admin/UserEditorPasswordFields';
import { UserLoginDisabledField } from '@/components/admin/UserLoginDisabledField';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import type { UserFormState } from '@/hooks/useUsersPageState';
import { formAlertBanner } from '@/lib/formAlertBanner';
import type { UserRoleFieldExtension } from '@/modules/userRoleField';
import { match } from 'ts-pattern';

/** ユーザー編集フォームの 1 項目更新 */
type UserFormSetter = <K extends keyof UserFormState>(
  key: K,
  v: UserFormState[K],
) => void;

/** ログイン不可欄を出すか */
function shouldShowLoginDisabled(
  canEditLoginDisabled: boolean,
  form: UserFormState,
): boolean {
  return canEditLoginDisabled && form.id !== undefined;
}

/** ロール欄（読込中 / 本体 / モジュール拡張） */
function UserEditorRoleSlot({
  form,
  set,
  fieldErrors,
  roleEditable,
  allowCustomerRole,
  profileLocked,
  roleFieldExtension,
}: {
  form: UserFormState;
  set: UserFormSetter;
  fieldErrors: Record<string, string>;
  roleEditable: boolean;
  allowCustomerRole: boolean;
  profileLocked: boolean;
  roleFieldExtension: UserRoleFieldExtension | null | undefined;
}) {
  const { t } = useAdminI18n();

  return match(roleFieldExtension)
    .with(undefined, () => (
      <p className='text-sm text-slate-500'>{t('ui.common.loading')}</p>
    ))
    .with(null, () => (
      <AssignableUserRoleField
        form={form}
        set={set}
        fieldErrors={fieldErrors}
        editable={roleEditable && !profileLocked}
        allowCustomerRole={allowCustomerRole}
      />
    ))
    .otherwise((extension) => {
      const Field = extension.Field;

      return (
        <Field
          form={form}
          set={set}
          fieldErrors={fieldErrors}
          editable={roleEditable && !profileLocked}
          allowCustomerRole={allowCustomerRole}
        />
      );
    });
}

/** 名前・メール・パスワード・ロール・ログイン不可 */
function UserEditorFormFields({
  form,
  set,
  fieldErrors,
  roleEditable,
  allowCustomerRole,
  passwordEditable,
  canEditLoginDisabled,
  profileLocked,
  roleFieldExtension,
}: {
  form: UserFormState;
  set: UserFormSetter;
  fieldErrors: Record<string, string>;
  roleEditable: boolean;
  allowCustomerRole: boolean;
  passwordEditable: boolean;
  canEditLoginDisabled: boolean;
  profileLocked: boolean;
  roleFieldExtension: UserRoleFieldExtension | null | undefined;
}) {
  const { t } = useAdminI18n();

  return (
    <>
      {profileLocked ? (
        <p className='rounded border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900'>
          {t('ui.users.superuserUpdateForbiddenHint')}
        </p>
      ) : null}
      {form.id !== undefined ? (
        <p className='text-sm text-slate-600'>
          <span className='text-slate-500'>{t('ui.users.memberId')}</span>
          {': '}
          <span className='font-medium tabular-nums text-slate-900'>
            {form.id}
          </span>
        </p>
      ) : null}
      <AdminInput
        value={form.name}
        onChange={(e) => set('name', e.target.value)}
        placeholder={t('ui.common.name')}
        className='w-full'
        error={fieldErrors.name}
        disabled={profileLocked}
      />
      {fieldErrors.name ? (
        <p className='text-sm text-red-600'>{fieldErrors.name}</p>
      ) : null}
      <AdminInput
        type='email'
        value={form.email}
        onChange={(e) => set('email', e.target.value)}
        placeholder={t('ui.common.email')}
        className='w-full'
        required
        error={fieldErrors.email}
        disabled={profileLocked}
      />
      {fieldErrors.email ? (
        <p className='text-sm text-red-600'>{fieldErrors.email}</p>
      ) : null}
      {match(form.id)
        .with(undefined, () => (
          <UserCreatePasswordField
            form={form}
            set={set}
            fieldErrors={fieldErrors}
          />
        ))
        .otherwise(() => (
          <UserEditPasswordFields
            form={form}
            set={set}
            fieldErrors={fieldErrors}
            passwordEditable={passwordEditable && !profileLocked}
          />
        ))}
      <UserEditorRoleSlot
        form={form}
        set={set}
        fieldErrors={fieldErrors}
        roleEditable={roleEditable}
        allowCustomerRole={allowCustomerRole}
        profileLocked={profileLocked}
        roleFieldExtension={roleFieldExtension}
      />
      {shouldShowLoginDisabled(canEditLoginDisabled, form) ? (
        <UserLoginDisabledField
          form={form}
          set={set}
          error={fieldErrors.loginDisabled}
        />
      ) : null}
    </>
  );
}

/** 送信・キャンセル */
function UserEditorFormActions({
  formId,
  saving,
  onCancel,
  profileLocked,
  roleFieldReady,
}: {
  formId: number | undefined;
  saving: boolean;
  onCancel?: () => void;
  profileLocked: boolean;
  roleFieldReady: boolean;
}) {
  const { t } = useAdminI18n();

  return (
    <div className='grid grid-cols-2 gap-2 sm:flex sm:flex-wrap'>
      {profileLocked ? null : (
        <AdminButton
          type='submit'
          disabled={saving || !roleFieldReady}
          className='w-full sm:w-auto'
        >
          {formId ? t('ui.common.update') : t('ui.common.add')}
        </AdminButton>
      )}
      {formId && onCancel ? (
        <AdminButton
          type='button'
          variant='secondary'
          onClick={onCancel}
          className='w-full sm:w-auto'
        >
          {t('ui.common.cancel')}
        </AdminButton>
      ) : null}
    </div>
  );
}

/** ユーザー作成・編集フォーム */
export function UserEditorForm({
  form,
  set,
  banner,
  fieldErrors,
  saving,
  onSubmit,
  onCancel,
  roleEditable = true,
  allowCustomerRole = true,
  passwordEditable = true,
  canEditLoginDisabled = false,
  profileLocked = false,
  roleFieldExtension = null,
}: {
  form: UserFormState;
  set: UserFormSetter;
  banner: string | null;
  fieldErrors: Record<string, string>;
  saving: boolean;
  onSubmit: (e: React.SubmitEvent) => void;
  onCancel?: () => void;
  /** false のときロールセレクトを出さない */
  roleEditable?: boolean;
  /** false のとき会員ロールを選択肢に出さない（編集時） */
  allowCustomerRole?: boolean;
  /** false のときパスワード変更 UI を出さない */
  passwordEditable?: boolean;
  /** true のときログイン不可フラグを出せる */
  canEditLoginDisabled?: boolean;
  /** true のときスーパーユーザを他者が見ている読取専用 */
  profileLocked?: boolean;
  /** 有効モジュールのロール欄拡張（undefined=読込中 / null=本体のみ） */
  roleFieldExtension?: UserRoleFieldExtension | null;
}) {
  const { t } = useAdminI18n();

  return (
    <AdminPanel
      title={form.id ? t('ui.users.editUser') : t('ui.users.addUser')}
      className='space-y-3'
    >
      <form
        onSubmit={(e) => {
          if (profileLocked) {
            e.preventDefault();
            return;
          }
          onSubmit(e);
        }}
        className='space-y-3'
        noValidate
      >
        <AdminFormAlerts banner={formAlertBanner(banner, fieldErrors)} />
        <div className='grid gap-2'>
          <UserEditorFormFields
            form={form}
            set={set}
            fieldErrors={fieldErrors}
            roleEditable={roleEditable}
            allowCustomerRole={allowCustomerRole}
            passwordEditable={passwordEditable}
            canEditLoginDisabled={canEditLoginDisabled}
            profileLocked={profileLocked}
            roleFieldExtension={roleFieldExtension}
          />
          <UserEditorFormActions
            formId={form.id}
            saving={saving}
            onCancel={onCancel}
            profileLocked={profileLocked}
            roleFieldReady={roleFieldExtension !== undefined}
          />
        </div>
      </form>
    </AdminPanel>
  );
}
