import { ConfirmDialog } from '@/components/ConfirmDialog';
import {
  AdminButton,
  AdminFieldError,
  AdminIconActionButton,
  AdminInput,
} from '@/components/admin/ui';
import { useTermRowController } from '@/components/admin/useTermRowController';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { clearFormFieldError } from '@/lib/clearFormFieldError';
import {
  resolveTaxonomyName,
  type TaxonomyNameMap,
} from '@/lib/taxonomyTranslatable';
import { type Dispatch, type SetStateAction } from 'react';

/** カテゴリ・タグの 1 件 */
export interface Term {
  id: number;
  slug: string;
  nameMap: TaxonomyNameMap;
}

/** ターム編集フォーム */
function TermEditForm({
  name,
  slug,
  busy,
  fieldErrors,
  onNameChange,
  onSlugChange,
  onSave,
  onCancel,
}: {
  name: string;
  slug: string;
  busy: boolean;
  fieldErrors: Record<string, string>;
  onNameChange: (value: string) => void;
  onSlugChange: (value: string) => void;
  onSave: () => void;
  onCancel: () => void;
}) {
  const { t } = useAdminI18n();

  return (
    <li className='space-y-2 rounded border border-slate-300 bg-white p-3'>
      <div>
        <AdminInput
          value={name}
          onChange={(e) => onNameChange(e.target.value)}
          placeholder={t('ui.common.name')}
          error={fieldErrors.name}
        />
        <AdminFieldError message={fieldErrors.name} />
      </div>
      <div>
        <AdminInput
          value={slug}
          onChange={(e) => onSlugChange(e.target.value)}
          placeholder={t('ui.common.slug')}
          error={fieldErrors.slug}
        />
        <AdminFieldError message={fieldErrors.slug} />
      </div>
      <div className='flex flex-wrap gap-2'>
        <AdminButton type='button' disabled={busy} onClick={onSave}>
          {busy ? t('ui.common.saving') : t('ui.common.save')}
        </AdminButton>
        <AdminButton
          type='button'
          variant='secondary'
          disabled={busy}
          onClick={onCancel}
        >
          {t('ui.common.cancel')}
        </AdminButton>
      </div>
    </li>
  );
}

/** ターム表示行のアクション */
function TermRowActions({
  displayName,
  slug,
  onEdit,
  onDeleteRequest,
}: {
  displayName: string;
  slug: string;
  onEdit: () => void;
  onDeleteRequest: () => void;
}) {
  return (
    <li className='flex items-center justify-between gap-2 rounded border border-slate-300 bg-slate-50 px-3 py-2 text-sm'>
      <span className='min-w-0'>
        {displayName} <span className='text-slate-400'>/ {slug}</span>
      </span>
      <div className='flex shrink-0 gap-2'>
        <AdminIconActionButton action='edit' onClick={onEdit} />
        <AdminIconActionButton action='delete' onClick={onDeleteRequest} />
      </div>
    </li>
  );
}

/** 行編集のバナー連携付きフィールドエラー消去 */
function clearTermFieldError(
  setFieldErrors: Dispatch<SetStateAction<Record<string, string>>>,
  onError: (message: string) => void,
  key: string,
) {
  clearFormFieldError(setFieldErrors, (banner) => onError(banner ?? ''), key);
}

/** 表示モードの行＋削除確認 */
function TermRowDisplay({
  displayName,
  slug,
  pendingDelete,
  confirmBusy,
  onEdit,
  onDeleteRequest,
  onConfirmDelete,
  onCancelDelete,
}: {
  displayName: string;
  slug: string;
  pendingDelete: boolean;
  confirmBusy: boolean;
  onEdit: () => void;
  onDeleteRequest: () => void;
  onConfirmDelete: () => void;
  onCancelDelete: () => void;
}) {
  const { t } = useAdminI18n();

  return (
    <>
      <TermRowActions
        displayName={displayName}
        slug={slug}
        onEdit={onEdit}
        onDeleteRequest={onDeleteRequest}
      />
      <ConfirmDialog
        open={pendingDelete}
        title={t('ui.confirm.deleteTerm.title')}
        message={t('ui.confirm.deleteNamed', { title: displayName })}
        confirmLabel={t('ui.common.delete')}
        busy={confirmBusy}
        onConfirm={onConfirmDelete}
        onCancel={onCancelDelete}
      />
    </>
  );
}

/** ターム 1 行（表示・編集・削除） */
export function TermRow({
  term,
  kind,
  onChanged,
  onError,
}: {
  term: Term;
  kind: 'categories' | 'tags';
  onChanged: () => void;
  onError: (message: string) => void;
}) {
  const row = useTermRowController({
    termId: term.id,
    kind,
    initialSlug: term.slug,
    initialNameMap: term.nameMap,
    onChanged,
    onError,
  });

  const displayName = resolveTaxonomyName(
    term.nameMap,
    row.editLocale,
    row.fallbackLocale,
  );
  const editName = row.editNameMap[row.editLocale] ?? '';

  if (row.editing) {
    return (
      <TermEditForm
        name={editName}
        slug={row.slug}
        busy={row.busy}
        fieldErrors={row.fieldErrors}
        onNameChange={(value) => {
          row.setEditNameMap((prev) => ({ ...prev, [row.editLocale]: value }));
          clearTermFieldError(row.setFieldErrors, onError, 'name');
        }}
        onSlugChange={(value) => {
          row.setSlug(value);
          clearTermFieldError(row.setFieldErrors, onError, 'slug');
        }}
        onSave={() => void row.saveEdit()}
        onCancel={row.stopEdit}
      />
    );
  }

  return (
    <TermRowDisplay
      displayName={displayName}
      slug={term.slug}
      pendingDelete={row.pendingDelete}
      confirmBusy={row.confirmBusy}
      onEdit={row.startEdit}
      onDeleteRequest={() => row.setPendingDelete(true)}
      onConfirmDelete={() => void row.confirmDelete()}
      onCancelDelete={() => {
        if (!row.confirmBusy) row.setPendingDelete(false);
      }}
    />
  );
}
