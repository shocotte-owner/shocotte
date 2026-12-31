/**
 * layout.tsx ソース生成
 */
import { layoutExportNameFromSlug } from './catalog';
import {
  buildThemePageI18nPreamble,
  layoutUsesThemePageI18n,
} from './emit-theme-i18n-preamble';
import { indentJsxBody } from './emit-theme-indent';
import { publicHrefImportLine } from './emit-theme-js-imports';
import { googleFontsStylesheetHref } from './emit-theme-layout-font';

/**
 * JSX がコンポーネントタグを使っているか（CurrentAnchor 等の接頭辞と区別する）
 *
 * @param jsxBody 変換済み JSX
 * @param name コンポーネント名
 */
function jsxUsesComponent(jsxBody: string, name: string): boolean {
  return new RegExp(`<${name}[\\s>/]`).test(jsxBody);
}

/**
 * layout が使う frame コンポーネントの destructure
 *
 * @param jsxBody 変換済み JSX
 */
function layoutFrameDestructure(jsxBody: string): string {
  const names: string[] = [];
  if (jsxUsesComponent(jsxBody, 'SiteNav')) {
    names.push('SiteNav');
  }

  if (jsxUsesComponent(jsxBody, 'SiteUserMenu')) {
    names.push('SiteUserMenu');
  }

  if (!jsxBody.includes('<footer') && jsxUsesComponent(jsxBody, 'SiteFooter')) {
    names.push('SiteFooter');
  }

  return names.length > 0 ? `  const { ${names.join(', ')} } = frame;\n` : '';
}

/**
 * layout の return 用 JSX。Google フォントは実行時の link（next/font は書かない）
 *
 * @param jsxBody 変換済みシェル JSX
 * @param fontSans font-sans トークン値
 */
function layoutReturnJsx(jsxBody: string, fontSans: string): string {
  const href = googleFontsStylesheetHref(fontSans);
  if (href === '') {
    return indentJsxBody(jsxBody, 4);
  }

  return `    <>
      <link rel="stylesheet" href="${href}" />
${indentJsxBody(jsxBody, 6)}
    </>`;
}

/**
 * layout props のうち任意のものを組み立てる
 *
 * @param jsxBody 変換済み JSX
 */
function layoutOptionalProps(jsxBody: string): string {
  const headerExtras = jsxBody.includes('{headerExtras}')
    ? '  headerExtras,\n'
    : '';
  const breadcrumbItems = jsxBody.includes('breadcrumbItems')
    ? '  breadcrumbItems,\n'
    : '';

  return `${headerExtras}${breadcrumbItems}`;
}

/**
 * layout 先頭の import 群
 *
 * @param jsxBody 変換済み JSX
 * @param layoutI18nImports i18n preamble imports
 */
function layoutLeadingImports(
  jsxBody: string,
  layoutI18nImports: string,
): string {
  const sanitizeImport = layoutNeedsFooterHtmlSanitize(jsxBody)
    ? `import { sanitizeHtml } from '@/lib/html';
`
    : '';
  const footerLinkColumnsImport = jsxBody.includes('footerLinkColumns.map')
    ? `import { DEFAULT_ADMIN_BASE_PATH } from '@/lib/adminPath';
import {
  filterPublicFooterLinkColumns,
  parseFooterLinkColumns,
} from '@/lib/siteFooterLinkColumns';
`
    : '';
  const navCurrentImport = jsxBody.includes('<SiteNavCurrentAnchor')
    ? `import { SiteNavCurrentAnchor } from '@/themes/_shared/frame/SiteNavCurrentAnchor';
`
    : '';
  const importedNavImport = jsxBody.includes('<ImportedSiteNav')
    ? `import { ImportedSiteNav } from '@/themes/_shared/frame/ImportedSiteNav';
`
    : '';
  const siteBreadcrumbImport = jsxUsesComponent(jsxBody, 'SiteBreadcrumb')
    ? `import { SiteBreadcrumb } from '@/themes/_shared/breadcrumb/SiteBreadcrumb';
`
    : '';

  return `${sanitizeImport}${footerLinkColumnsImport}${navCurrentImport}${importedNavImport}${siteBreadcrumbImport}${publicHrefImportLine(jsxBody)}${layoutI18nImports}`;
}

/**
 * フッター HTML bind を sanitize するか
 *
 * @param jsxBody 変換済み JSX
 */
function layoutNeedsFooterHtmlSanitize(jsxBody: string): boolean {
  return (
    jsxBody.includes('safeSiteFooterDescriptionHtml') ||
    jsxBody.includes('safeSiteFooterCopyrightHtml')
  );
}

/**
 * layout 本体前の const 束縛
 *
 * @param jsxBody 変換済み JSX
 * @param layoutI18nSetup i18n preamble setup
 */
function layoutBindings(jsxBody: string, layoutI18nSetup: string): string {
  const siteNameBinding = /\{siteName}/.test(jsxBody)
    ? `  const siteName = settings.siteName ?? 'Shocotte';
`
    : '';
  const footerHtmlSanitizeBinding = layoutNeedsFooterHtmlSanitize(jsxBody)
    ? `  const safeSiteFooterDescriptionHtml = settings.siteFooterDescriptionHtml?.trim()
    ? await sanitizeHtml(settings.siteFooterDescriptionHtml)
    : '';
  const safeSiteFooterCopyrightHtml = settings.siteFooterCopyrightHtml?.trim()
    ? await sanitizeHtml(settings.siteFooterCopyrightHtml)
    : '';
`
    : '';
  const footerLinkColumnsBinding = jsxBody.includes('footerLinkColumns.map')
    ? `  const footerLinkColumns = filterPublicFooterLinkColumns(
    parseFooterLinkColumns(settings.siteFooterLinkColumns),
    DEFAULT_ADMIN_BASE_PATH,
  );
`
    : '';

  return `${layoutI18nSetup}${siteNameBinding}${footerHtmlSanitizeBinding}  const navItems = parseNavItems(settings.navItems);
${footerLinkColumnsBinding}${layoutFrameDestructure(jsxBody)}`;
}

/**
 * layout.tsx ソースを生成する
 *
 * @param slug テーマ slug
 * @param jsxBody 変換済み JSX
 * @param fontSans font-sans トークン値
 */
export function buildLayoutSource(
  slug: string,
  jsxBody: string,
  fontSans = '',
): string {
  const exportName = layoutExportNameFromSlug(slug);
  const layoutI18n = layoutUsesThemePageI18n(jsxBody)
    ? buildThemePageI18nPreamble(jsxBody, slug)
    : { imports: '', setup: '', async: false };
  const layoutAsyncKeyword =
    layoutI18n.async || layoutNeedsFooterHtmlSanitize(jsxBody) ? 'async ' : '';

  return `${layoutLeadingImports(jsxBody, layoutI18n.imports)}import { parseNavItems } from '@/lib/siteMetadata';
import type { SiteLayoutProps } from '@/themes/_shared/contracts';
import { cmsHtmlSource } from './cms-html-source';
import Link from 'next/link';

/** ${slug} テーマの公開サイトシェル */
export ${layoutAsyncKeyword}function ${exportName}({
  children,
  session,
  settings,
  canAccessBackend,
${layoutOptionalProps(jsxBody)}  frame,
}: SiteLayoutProps) {
  void cmsHtmlSource;
${layoutBindings(jsxBody, layoutI18n.setup)}
  return (
${layoutReturnJsx(jsxBody, fontSans)}
  );
}
`;
}
