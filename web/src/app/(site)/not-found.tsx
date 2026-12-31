import { fetchPublicI18n } from '@/lib/publicI18nServer';
import { fetchSettings } from '@/lib/settings';
import {
  metadataForPublicMissing,
  renderPublicMissingOrNotFound,
} from '@/themes/_shared/pages/renderPublicNotFoundPage';
import type { Metadata } from 'next';

/**
 * `(site)` 配下の HTTP 404 境界。テーマ layout 付きで欠け画面を描く。
 * ルート `app/not-found.tsx` にはテーマを載せない（描画ループ防止）
 */
export async function generateMetadata(): Promise<Metadata> {
  const [settings, publicI18n] = await Promise.all([
    fetchSettings(),
    fetchPublicI18n(),
  ]);

  return metadataForPublicMissing(settings, publicI18n);
}

/** 公開欠け URL の本文（登録／既定） */
export default async function SiteNotFoundPage() {
  return renderPublicMissingOrNotFound();
}
