import { PublicSiteNotFoundDefaultBody } from '@/components/site/PublicSiteNotFoundDefaultBody';

/**
 * ルート 404。テーマは載せない（描画ループ防止）。
 * 公開の欠け URL は `(site)` 届け先で既定／登録内容を出す
 */
export default async function NotFound() {
  return <PublicSiteNotFoundDefaultBody />;
}
