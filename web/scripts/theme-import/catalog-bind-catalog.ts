/**
 * MCP / ブリーフ向け CMS bind カタログ（変換式は catalog-binds.ts）
 */
import {
  THEME_BIND_EXPRESSIONS,
  THEME_BIND_HREF_EXPRESSIONS,
  THEME_BIND_SRC_EXPRESSIONS,
  THEME_HTML_BIND_KEYS,
} from './catalog-binds';
import {
  THEME_FOOTER_LINK_COLUMN_BIND_KEYS,
  THEME_FOOTER_LINK_ITEM_BIND_HREF_KEYS,
  THEME_FOOTER_LINK_ITEM_BIND_KEYS,
  THEME_FORM_PART_ROW_BIND_KEYS,
  THEME_LAYOUT_FOOTER_REQUIRED_BIND_KEYS,
  THEME_LIST_MAP_ARTICLE_BIND_HREF_KEYS,
  THEME_LIST_MAP_ARTICLE_BIND_KEYS,
  THEME_LIST_MAP_NAV_BIND_HREF_KEYS,
  THEME_LIST_MAP_NAV_BIND_KEYS,
  THEME_LIST_MAP_PRODUCT_BIND_HREF_KEYS,
  THEME_LIST_MAP_PRODUCT_BIND_KEYS,
} from './catalog-list-map-snippets';

/** 部品 HTML で使う bind 属性名 */
export type ThemeBindAttr =
  'data-shocotte-bind' | 'data-shocotte-bind-href' | 'data-shocotte-bind-src';

/** MCP カタログに載せる CMS bind 1 件 */
export type ThemeBindCatalogEntry = {
  key: string;
  attr: ThemeBindAttr;
  description: string;
  requiredWhen: readonly string[];
  html: boolean;
};

const THEME_BIND_KEY_DESCRIPTIONS: Readonly<Record<string, string>> = {
  'settings.siteName': 'サイト名（ロゴ横テキスト等）',
  'settings.siteDescription': 'サイト説明',
  'settings.siteFooterDescriptionHtml':
    'フッター説明文（管理の公開フッター。HTML。取込 layout は sanitizeHtml 済みを表示）',
  'settings.siteFooterCopyrightHtml':
    'フッターコピーライト（管理の公開フッター。HTML。取込 layout は sanitizeHtml 済みを表示）',
  siteName: 'サイト名の別名（通常は settings.siteName）',
  'article.title': '記事タイトル',
  'article.excerpt': '記事抜粋',
  'article.publishedAt':
    '記事公開日。部品サンプルは主言語の表示上書き（取込が publishedDatePatternsWithDefaults）。標準は公開翻訳 ui.dateFormats.published。日付に見えなければ上書きなし',
  'article.categoryLabel':
    '記事代表カテゴリ名（バッジ用。複数時は名前昇順の先頭。任意）',
  'article.tagLabel':
    '記事代表タグ名（バッジ用。複数時は名前昇順の先頭。任意）',
  'article.slug': '記事スラッグ（テキスト。詳細 URL は bind-href）',
  'product.name': '商品名',
  'product.slug': '商品スラッグ（テキスト。詳細 URL は bind-href）',
  'product.price': '商品価格（表示用。formatPublicEcPrice）',
  'product.primaryMediaUrl':
    '商品主画像 URL（mediaUrls[0]。一覧サムネ。未設定時は取込が空枠）',
  'nav.label': 'ヘッダ nav ラベル',
  'form.part.label': 'フォームフィールドラベル（必須マーク付き）',
  'footer.column.title': 'フッター列見出し',
  'footer.link.label': 'フッターリンクラベル',
  'page.title': '固定ページタイトル',
  title: '汎用タイトル（部品内 `{title}`）',
  'p.page.title': 'TOP 固定ページモードのページタイトル',
  'p.article.title': 'TOP 記事モードの記事タイトル',
  'data-shocotte-bind-href:article.slug':
    '記事詳細 URL（`/articles/{slug}?from=` + 一覧相対 URL。emit が listBackHref を束縛）',
  'data-shocotte-bind-href:product.slug':
    '商品詳細 URL（`/shop/products/{slug}?from=` + カタログ相対 URL。emit が listBackHref を束縛）',
  'nav.href': 'ヘッダ nav リンク先',
  'footer.link.href': 'フッターリンク先',
};

/**
 * キー配列に含まれるか
 *
 * @param keys 判定対象
 * @param key bind キー
 */
function includesBindKey(keys: readonly string[], key: string): boolean {
  return keys.includes(key);
}

/**
 * data-shocotte-bind が必須になる条件
 *
 * @param key bind キー
 */
function requiredWhenForBind(key: string): string[] {
  const when: string[] = [];
  if (includesBindKey(THEME_LIST_MAP_ARTICLE_BIND_KEYS, key)) {
    when.push('articles / hub-articles の list-map 1 行テンプレ');
  }
  if (includesBindKey(THEME_LIST_MAP_PRODUCT_BIND_KEYS, key)) {
    when.push('products の list-map 1 行テンプレ');
  }
  if (includesBindKey(THEME_LIST_MAP_NAV_BIND_KEYS, key)) {
    when.push('nav の list-map 1 行テンプレ');
  }
  if (includesBindKey(THEME_FOOTER_LINK_COLUMN_BIND_KEYS, key)) {
    when.push('footer-link-columns の列テンプレ');
  }
  if (includesBindKey(THEME_FOOTER_LINK_ITEM_BIND_KEYS, key)) {
    when.push('footer-link-columns のリンク 1 件テンプレ');
  }
  if (includesBindKey(THEME_LAYOUT_FOOTER_REQUIRED_BIND_KEYS, key)) {
    when.push('layout.shell の footer スロットを使うとき');
  }
  if (includesBindKey(THEME_FORM_PART_ROW_BIND_KEYS, key)) {
    when.push('form-view の form-part-row テンプレを使うとき');
  }

  return when;
}

/**
 * data-shocotte-bind-href が必須になる条件
 *
 * @param key bind-href キー
 */
function requiredWhenForHref(key: string): string[] {
  const when: string[] = [];
  if (includesBindKey(THEME_LIST_MAP_ARTICLE_BIND_HREF_KEYS, key)) {
    when.push('articles / hub-articles の list-map 1 行テンプレ');
  }
  if (includesBindKey(THEME_LIST_MAP_PRODUCT_BIND_HREF_KEYS, key)) {
    when.push('products の list-map 1 行テンプレ');
  }
  if (includesBindKey(THEME_LIST_MAP_NAV_BIND_HREF_KEYS, key)) {
    when.push('nav の list-map 1 行テンプレ');
  }
  if (includesBindKey(THEME_FOOTER_LINK_ITEM_BIND_HREF_KEYS, key)) {
    when.push('footer-link-columns のリンク 1 件テンプレ');
  }

  return when;
}

/**
 * bind キーの説明を返す（属性固有があればそちらを優先）
 *
 * @param attr bind 属性
 * @param key bind キー
 */
function descriptionFor(attr: ThemeBindAttr, key: string): string {
  const description =
    THEME_BIND_KEY_DESCRIPTIONS[`${attr}:${key}`] ??
    THEME_BIND_KEY_DESCRIPTIONS[key];
  if (description === undefined) {
    throw new Error(
      `Missing CMS bind catalog description for ${attr}="${key}". Add it next to THEME_BIND_*_EXPRESSIONS.`,
    );
  }

  return description;
}

/**
 * 変換式マップからカタログ行を組み立てる
 *
 * @param expressions 変換式
 * @param attr bind 属性
 * @param requiredWhen 必須条件
 */
function entriesFor(
  expressions: Readonly<Record<string, string>>,
  attr: ThemeBindAttr,
  requiredWhen: (key: string) => readonly string[],
): ThemeBindCatalogEntry[] {
  return Object.keys(expressions).map((key) => ({
    key,
    attr,
    description: descriptionFor(attr, key),
    requiredWhen: requiredWhen(key),
    html: attr === 'data-shocotte-bind' && THEME_HTML_BIND_KEYS.has(key),
  }));
}

/**
 * 変換器が知る CMS bind を MCP / ブリーフ用に列挙する
 */
export function listThemeBindCatalogEntries(): ThemeBindCatalogEntry[] {
  return [
    ...entriesFor(
      THEME_BIND_EXPRESSIONS,
      'data-shocotte-bind',
      requiredWhenForBind,
    ),
    ...entriesFor(
      THEME_BIND_HREF_EXPRESSIONS,
      'data-shocotte-bind-href',
      requiredWhenForHref,
    ),
    ...entriesFor(
      THEME_BIND_SRC_EXPRESSIONS,
      'data-shocotte-bind-src',
      requiredWhenForSrc,
    ),
  ];
}

/**
 * data-shocotte-bind-src が必須になる条件
 *
 * @param key bind-src キー
 */
function requiredWhenForSrc(key: string): string[] {
  if (key === 'product.primaryMediaUrl') {
    return ['products の list-map 1 行テンプレ'];
  }

  return [];
}
