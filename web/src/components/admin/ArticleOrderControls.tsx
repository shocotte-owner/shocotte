import { AdminAlertBanner } from '@/components/admin/AdminAlertBanner';
import { AdminButton, AdminButtonLink } from '@/components/admin/ui';
import type { ArticleOrderMode } from '@/hooks/useArticleOrderMode';
import type { AdminTranslateFn } from '@/lib/adminI18nHelpers';

/** 記事一覧ヘッダーの通常操作 */
export function ArticlePageActions({
  ordering,
  onEnter,
  t,
}: {
  ordering: boolean;
  onEnter: () => void;
  t: AdminTranslateFn;
}) {
  if (ordering) {
    return null;
  }

  return (
    <>
      <AdminButton
        variant='secondary'
        className='w-full sm:w-auto'
        onClick={onEnter}
      >
        {t('ui.lists.articleOrderEdit')}
      </AdminButton>
      <AdminButtonLink href='/admin/articles/new' className='w-full sm:w-auto'>
        {t('ui.lists.addPost')}
      </AdminButtonLink>
    </>
  );
}

/** 記事表示順の保存・破棄・終了操作 */
export function ArticleOrderToolbar({
  order,
  onSave,
  t,
}: {
  order: ArticleOrderMode;
  onSave: () => void;
  t: AdminTranslateFn;
}) {
  if (!order.ordering) {
    return null;
  }

  return (
    <>
      {order.dirty ? (
        <AdminAlertBanner
          tone='info'
          message={t('ui.lists.articleOrderUnsaved')}
        />
      ) : null}
      <div className='mb-4 flex flex-wrap gap-2'>
        <AdminButton
          disabled={
            order.busy || order.loading || !order.dirty || order.total === 0
          }
          onClick={onSave}
        >
          {t('ui.common.save')}
        </AdminButton>
        <AdminButton
          variant='secondary'
          disabled={order.busy || order.loading || !order.dirty}
          onClick={order.discard}
        >
          {t('ui.lists.articleOrderDiscard')}
        </AdminButton>
        <AdminButton
          variant='ghost'
          disabled={order.busy || order.loading || order.dirty}
          onClick={order.leave}
        >
          {t('ui.lists.articleOrderNormal')}
        </AdminButton>
      </div>
    </>
  );
}
