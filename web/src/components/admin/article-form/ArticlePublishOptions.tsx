import { AdminDatetimeField } from '@/components/admin/AdminDatetimeField';
import {
  AdminFieldError,
  AdminLabel,
  AdminPanel,
  AdminSelect,
} from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { translateAdminEnum } from '@/lib/adminI18nHelpers';
import type { ArticleFormSet, ArticleFormValues } from './articleFormTypes';

/** 記事の公開設定パネル */
export function ArticlePublishOptions({
  values,
  set,
  fieldErrors,
}: {
  values: ArticleFormValues;
  set: ArticleFormSet;
  fieldErrors: Record<string, string>;
}) {
  const { t } = useAdminI18n();

  return (
    <AdminPanel title={t('ui.forms.publishSettings')} className='space-y-3'>
      <div>
        <AdminLabel htmlFor='article-status'>{t('ui.forms.status')}</AdminLabel>
        <AdminSelect
          id='article-status'
          value={values.status}
          onChange={(e) =>
            set('status', e.target.value as ArticleFormValues['status'])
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
        <AdminLabel htmlFor='article-visibility'>
          {t('ui.lists.visibility')}
        </AdminLabel>
        <AdminSelect
          id='article-visibility'
          value={values.visibility}
          onChange={(e) =>
            set('visibility', e.target.value as ArticleFormValues['visibility'])
          }
          className='mt-2'
          error={fieldErrors.visibility}
        >
          <option value='public'>{t('ui.status.publicArticle')}</option>
          <option value='member'>{t('ui.status.memberOnly')}</option>
        </AdminSelect>
        <AdminFieldError message={fieldErrors.visibility} />
      </div>
      <div>
        <AdminLabel htmlFor='article-published-at'>
          {t('ui.forms.publishedAt')}
        </AdminLabel>
        <AdminDatetimeField
          id='article-published-at'
          value={values.publishedAt}
          onChange={(v) => set('publishedAt', v)}
          error={fieldErrors.publishedAt}
        />
        <AdminFieldError message={fieldErrors.publishedAt} />
      </div>
    </AdminPanel>
  );
}
