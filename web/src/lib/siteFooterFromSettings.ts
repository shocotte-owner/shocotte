import type { SiteSettings } from '@/lib/siteSettingsShared';
import type { SiteFooterProps } from '@/themes/_shared/contracts';

/**
 * 設定から SiteFooter 用 props を組み立てる
 *
 * @param settings 公開サイト設定
 * @param siteName 表示用サイト名
 */
export function siteFooterPropsFromSettings(
  settings: SiteSettings,
  siteName: string,
): SiteFooterProps {
  return {
    siteName,
    descriptionHtml: settings.siteFooterDescriptionHtml,
    copyrightHtml: settings.siteFooterCopyrightHtml,
    linkColumnsJson: settings.siteFooterLinkColumns,
  };
}
