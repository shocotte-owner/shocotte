import { AdminFieldError, AdminInput, AdminLabel } from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { match } from 'ts-pattern';
import type { PageFormSet, PageFormValues } from './pageFormTypes';

/** eyebrow / lead のどちらを出すか（lead は通常固定のみ） */
type NormalStaticDecorKind = 'eyebrow' | 'lead';

/**
 * 固定ページの eyebrow（通常／ハブ／フォーム）または lead（通常固定のみ）入力
 */
export function NormalStaticDecorField({
  kind,
  values,
  set,
  fieldErrors,
}: {
  kind: NormalStaticDecorKind;
  values: PageFormValues;
  set: PageFormSet;
  fieldErrors: Record<string, string>;
}) {
  const { t } = useAdminI18n();

  if (kind === 'lead' && values.pageType !== 'normal') {
    return null;
  }

  if (
    kind === 'eyebrow' &&
    values.pageType !== 'normal' &&
    values.pageType !== 'articles' &&
    values.pageType !== 'form'
  ) {
    return null;
  }

  const { id, labelKey, value, error } = match(kind)
    .with('eyebrow', () => ({
      id: 'page-eyebrow',
      labelKey: 'ui.common.eyebrow',
      value: values.eyebrow,
      error: fieldErrors.eyebrow,
    }))
    .with('lead', () => ({
      id: 'page-lead',
      labelKey: 'ui.common.lead',
      value: values.lead,
      error: fieldErrors.lead,
    }))
    .exhaustive();

  return (
    <div>
      <AdminLabel htmlFor={id}>{t(labelKey)}</AdminLabel>
      <AdminInput
        id={id}
        value={value}
        onChange={(e) => set(kind, e.target.value)}
        className='mt-2'
        error={error}
      />
      <AdminFieldError message={error} />
    </div>
  );
}
