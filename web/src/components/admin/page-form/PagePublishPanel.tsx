import { AdminDatetimeField } from '@/components/admin/AdminDatetimeField';
import {
  AdminFieldError,
  AdminLabel,
  AdminPanel,
  AdminSelect,
} from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import {
  translateAdminEnum,
  translatePageVisibility,
} from '@/lib/adminI18nHelpers';
import { isArticlesParentPage } from '@/lib/articlesListPage';
import type { PageFormSet, PageFormValues } from './pageFormTypes';

/** 固定ページの公開設定パネル */
export function PagePublishPanel({
  values,
  set,
  fieldErrors,
}: {
  values: PageFormValues;
  set: PageFormSet;
  fieldErrors: Record<string, string>;
}) {
  const { t } = useAdminI18n();
  const parentLocked = isArticlesParentPage(values);

  return (
    <AdminPanel title={t('ui.forms.publishSettings')} className='space-y-3'>
      <div>
        <AdminLabel htmlFor='page-type'>{t('ui.forms.pageType')}</AdminLabel>
        <AdminSelect
          id='page-type'
          value={values.pageType}
          onChange={(e) =>
            set('pageType', e.target.value as PageFormValues['pageType'])
          }
          className='mt-2'
          error={fieldErrors.pageType}
          disabled={parentLocked}
        >
          <option value='normal'>
            {translateAdminEnum(t, 'pageType', 'normal')}
          </option>
          <option value='articles'>
            {translateAdminEnum(t, 'pageType', 'articles')}
          </option>
          <option value='form'>
            {translateAdminEnum(t, 'pageType', 'form')}
          </option>
        </AdminSelect>
        <AdminFieldError message={fieldErrors.pageType} />
      </div>
      <div>
        <AdminLabel htmlFor='page-status'>{t('ui.forms.status')}</AdminLabel>
        <AdminSelect
          id='page-status'
          value={values.status}
          onChange={(e) =>
            set('status', e.target.value as PageFormValues['status'])
          }
          className='mt-2'
          error={fieldErrors.status}
        >
          <option value='draft'>
            {translateAdminEnum(t, 'status', 'draft')}
          </option>
          <option value='published'>
            {translateAdminEnum(t, 'status', 'published')}
          </option>
        </AdminSelect>
        <AdminFieldError message={fieldErrors.status} />
      </div>
      <div>
        <AdminLabel htmlFor='page-visibility'>
          {t('ui.lists.visibility')}
        </AdminLabel>
        <AdminSelect
          id='page-visibility'
          value={values.visibility}
          onChange={(e) =>
            set('visibility', e.target.value as PageFormValues['visibility'])
          }
          className='mt-2'
          error={fieldErrors.visibility}
        >
          <option value='public'>{translatePageVisibility(t, 'public')}</option>
          <option value='member'>{translatePageVisibility(t, 'member')}</option>
        </AdminSelect>
        <AdminFieldError message={fieldErrors.visibility} />
      </div>
      <div>
        <AdminLabel htmlFor='page-published-at'>
          {t('ui.forms.publishedAt')}
        </AdminLabel>
        <AdminDatetimeField
          id='page-published-at'
          value={values.publishedAt}
          onChange={(v) => set('publishedAt', v)}
          error={fieldErrors.publishedAt}
        />
        <AdminFieldError message={fieldErrors.publishedAt} />
      </div>
    </AdminPanel>
  );
}
