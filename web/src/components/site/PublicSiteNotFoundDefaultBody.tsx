import { publicHref } from '@/lib/publicHref';
import {
  createServerPublicTranslate,
  fetchPublicI18n,
} from '@/lib/publicI18nServer';
import type { PublicI18nPayload } from '@/lib/publicI18nTypes';
import Link from 'next/link';

/**
 * 製品既定の 404 本文（公開 i18n）。
 * `(site)` 届け先でもルート `not-found` でも同じ文言を使う
 *
 * @param publicI18n 済みなら再利用（未指定なら取得）
 */
export async function PublicSiteNotFoundDefaultBody({
  publicI18n: initial,
}: {
  publicI18n?: PublicI18nPayload;
} = {}) {
  const publicI18n = initial ?? (await fetchPublicI18n());
  const t = createServerPublicTranslate(publicI18n);

  return (
    <div className='space-y-4 py-16 text-center'>
      <h1 className='text-2xl font-bold'>{t('ui.siteNotFound.title')}</h1>
      <p className='text-gray-600'>{t('ui.siteNotFound.body')}</p>
      <Link
        href={publicHref('/', publicI18n)}
        className='text-blue-600 hover:underline'
      >
        {t('ui.siteNotFound.toTop')}
      </Link>
    </div>
  );
}
