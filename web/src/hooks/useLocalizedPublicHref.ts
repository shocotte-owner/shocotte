import { usePublicI18n } from '@/hooks/usePublicI18n';
import { publicHref } from '@/lib/publicHref';

/**
 * クライアントで同一サイト href に訪問者 locale を付ける
 *
 * @param href 保存された無印 href
 */
export function useLocalizedPublicHref(href: string): string {
  const i18n = usePublicI18n();

  return publicHref(href, i18n);
}
