'use client';

import { useAdminI18n } from '@/hooks/useAdminI18n';
import { getApiErrorState } from '@/hooks/useAdminList';
import { storeAdminFlash } from '@/lib/adminFlash';
import { apiMutate } from '@/lib/browserClient';
import { useState } from 'react';

/** 公開確認待ちの行 */
interface PendingPublish {
  id: number;
  label: string | null;
}

/** 記事一覧のクイック公開（確認ダイアログ + PATCH） */
export function useArticleQuickPublish(reload: () => Promise<void>) {
  const { t } = useAdminI18n();
  const [pendingPublish, setPendingPublish] = useState<PendingPublish | null>(
    null,
  );
  const [publishBusy, setPublishBusy] = useState(false);

  /** 公開確認ダイアログを開く */
  function publish(id: number, label?: string) {
    setPendingPublish({ id, label: label ?? null });
  }

  /** 公開確認をキャンセルする */
  function cancelPublish() {
    if (!publishBusy) {
      setPendingPublish(null);
    }
  }

  /** 選択中の行を公開する */
  async function confirmPublish() {
    if (pendingPublish === null) {
      return;
    }
    setPublishBusy(true);
    try {
      await apiMutate('PATCH', `/admin/articles/${pendingPublish.id}/status`, {
        status: 'published',
      });
      storeAdminFlash(t('ui.flash.postPublished'));
      setPendingPublish(null);
      await reload();
    } catch (err) {
      const parsed = getApiErrorState(err, t);
      storeAdminFlash(parsed.banner, 'error');
    } finally {
      setPublishBusy(false);
    }
  }

  const publishConfirmMessage = pendingPublish?.label
    ? t('ui.confirm.publishNamed', { title: pendingPublish.label })
    : t('ui.confirm.publishPost.title');

  return {
    publish,
    publishConfirmOpen: pendingPublish !== null,
    publishConfirmMessage,
    publishConfirmTitle: t('ui.confirm.publishPost.title'),
    publishConfirmLabel: t('ui.common.publish'),
    publishBusy,
    confirmPublish,
    cancelPublish,
  };
}
