/**
 * data-shocotte-bind キーと JSX 式の対応（CMS データ差し込み）
 */
export const THEME_BIND_EXPRESSIONS: Readonly<Record<string, string>> = {
  'settings.siteName': "{settings.siteName ?? 'Shocotte'}",
  'settings.siteDescription': "{settings.siteDescription ?? ''}",
  'settings.siteFooterDescriptionHtml': '{safeSiteFooterDescriptionHtml}',
  'settings.siteFooterCopyrightHtml': '{safeSiteFooterCopyrightHtml}',
  siteName: '{siteName}',
  'article.title': '{article.title}',
  'article.excerpt': '{article.excerpt}',
  'article.publishedAt':
    '{formatPublishedDate(article.publishedAt, publishedDatePatternsWithDefaults("YYYY.MM.DD", publicI18n.primaryLocale), publicI18n.locale, { fallbackLocale: publicI18n.fallbackLocale, primaryLocale: publicI18n.primaryLocale })}',
  'article.categoryLabel': "{article.categoryLabel ?? ''}",
  'article.tagLabel': "{article.tagLabel ?? ''}",
  'article.slug': '{article.slug}',
  'product.name': '{product.name}',
  'product.slug': '{product.slug}',
  'product.price':
    '{<PublicEcPriceStack {...publicEcProductPrices(product)} currency={ecCurrency} t={t} />}',
  'nav.label': '{navItem.label}',
  'form.part.label': "{part.label}{part.required ? ' *' : ''}",
  'footer.column.title': '{footerColumn.title}',
  'footer.link.label': '{footerLink.label}',
  'page.title': '{page.title}',
  title: '{title}',
  'p.page.title': '{p.page.title}',
  'p.article.title': '{p.article.title}',
};

/** 記事詳細 URL（from に一覧相対 URL。path に訪問者 locale） */
export const THEME_ARTICLE_DETAIL_HREF_EXPRESSION =
  'publicHref(articleDetailHref(article.slug, listBackHref), publicI18n)';

/** 商品詳細 URL（from にカタログ相対 URL。path に訪問者 locale） */
export const THEME_PRODUCT_DETAIL_HREF_EXPRESSION =
  "publicHref(detailHrefWithListBack('/shop/products/' + product.slug, listBackHref), publicI18n)";
/** href 用 bind キー（data-shocotte-bind-href） */
export const THEME_BIND_HREF_EXPRESSIONS: Readonly<Record<string, string>> = {
  'article.slug': THEME_ARTICLE_DETAIL_HREF_EXPRESSION,
  'product.slug': THEME_PRODUCT_DETAIL_HREF_EXPRESSION,
  'nav.href': 'navItem.href',
  'footer.link.href': 'publicHref(footerLink.href, publicI18n)',
};

/** src 用 bind キー（data-shocotte-bind-src） */
export const THEME_BIND_SRC_EXPRESSIONS: Readonly<Record<string, string>> = {
  'product.primaryMediaUrl': 'product.mediaUrls[0]',
};

/** dangerouslySetInnerHTML で差し込む HTML bind キー */
export const THEME_HTML_BIND_KEYS = new Set<string>([
  'settings.siteFooterDescriptionHtml',
  'settings.siteFooterCopyrightHtml',
]);

/** 既知の bind キーか */
export function isKnownThemeBindKey(key: string): boolean {
  return key in THEME_BIND_EXPRESSIONS;
}

/**
 * bind キーから JSX 式を返す
 *
 * @param key data-shocotte-bind 値
 */
export function themeBindExpression(key: string): string {
  const expression = THEME_BIND_EXPRESSIONS[key];
  if (expression === undefined) {
    throw new Error(`Unknown data-shocotte-bind key: ${key}`);
  }

  return expression;
}

/** 既知の bind-src キーか */
export function isKnownThemeBindSrcKey(key: string): boolean {
  return key in THEME_BIND_SRC_EXPRESSIONS;
}

/**
 * bind-src キーから JSX 式を返す（src={...} の中身）
 *
 * @param key data-shocotte-bind-src 値
 */
export function themeBindSrcExpression(key: string): string {
  const expression = THEME_BIND_SRC_EXPRESSIONS[key];
  if (expression === undefined) {
    throw new Error(`Unknown data-shocotte-bind-src key: ${key}`);
  }

  return expression;
}

/** HTML bind キーか（フッター設定等） */
export function isThemeHtmlBindKey(key: string): boolean {
  return THEME_HTML_BIND_KEYS.has(key);
}

/**
 * bind キーから dangerouslySetInnerHTML 用の式を返す（外側の {} なし）
 *
 * @param key data-shocotte-bind 値
 */
export function themeBindInnerExpression(key: string): string {
  const wrapped = themeBindExpression(key);
  if (wrapped.startsWith('{') && wrapped.endsWith('}')) {
    return wrapped.slice(1, -1);
  }

  return wrapped;
}

/** 既知の bind-href キーか */
export function isKnownThemeBindHrefKey(key: string): boolean {
  return key in THEME_BIND_HREF_EXPRESSIONS;
}

/**
 * bind-href キーから JSX 式を返す（href={...} の中身）
 *
 * @param key data-shocotte-bind-href 値
 */
export function themeBindHrefExpression(key: string): string {
  const expression = THEME_BIND_HREF_EXPRESSIONS[key];
  if (expression === undefined) {
    throw new Error(`Unknown data-shocotte-bind-href key: ${key}`);
  }

  return expression;
}
