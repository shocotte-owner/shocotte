'use client';

import { UserEditorForm } from '@/components/admin/UserEditorForm';
import { UsersSubNav } from '@/components/admin/UsersSubNav';
import { AdminPageSection } from '@/components/admin/ui';
import { useAdminHref } from '@/hooks/useAdminHref';
import {
  useUserEditorForm,
  usersListPathForRole,
} from '@/hooks/useUsersPageState';
import { useRouter } from 'next/navigation';
import React from 'react';

/** ユーザー追加フォーム */
export function UserNewClient() {
  const router = useRouter();
  const toAdminHref = useAdminHref();
  const editor = useUserEditorForm();

  /** 作成を送信し、成功時はロールに応じた一覧へ遷移 */
  async function handleSubmit(e: React.SubmitEvent) {
    const saved = await editor.submit(e);
    if (saved) {
      router.push(toAdminHref(usersListPathForRole(saved.role)));
    }
  }

  return (
    <div className='space-y-6'>
      <UsersSubNav />
      <AdminPageSection>
        <UserEditorForm
          form={editor.form}
          set={editor.set}
          banner={editor.banner}
          fieldErrors={editor.fieldErrors}
          saving={editor.saving}
          onSubmit={handleSubmit}
          roleFieldExtension={editor.roleFieldExtension}
        />
      </AdminPageSection>
    </div>
  );
}
