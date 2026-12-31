/**
 * 部品カタログ
 * ブリーフ出力・部品リンター・HTML→TSX 変換器が共通参照する。
 */
import { EC_THEME_PART_CATALOG, type EcThemePartId } from './catalog-ec-parts';
import { LAYOUT_SHELL_HTML_CONSTRAINTS } from './catalog-layout-shell-constraints';
import {
  MEMBER_THEME_PART_CATALOG,
  type MemberThemePartId,
} from './catalog-member-parts';
import {
  LAYOUT_SHELL_SLOTS,
  PAGE_ARTICLE_DETAIL_SLOTS,
  PAGE_HOME_SLOTS,
  PAGE_TOP_SLOTS,
  type ThemePartSlotDefinition,
} from './catalog-part-slots';
import {
  PAGE_ARTICLE_LIST_SLOTS,
  PAGE_ARTICLES_HUB_SLOTS,
} from './catalog-part-slots-articles';
import { PAGE_FORM_SLOTS } from './catalog-part-slots-form';
import { PAGE_STATIC_SLOTS } from './catalog-part-slots-static';
import { POST_IMPORT_CONVERT_STRIP_CONSTRAINTS } from './catalog-post-import-visual-contract';
import type { ThemeSlotId } from './catalog-slot-ids';
import { pascalCaseFromSlug } from './catalog-slug';
import {
  isKnownShocotteTokenId,
  SHOCOTTE_TOKEN_CSS_VARS,
  THEME_SHOCOTTE_TOKEN_DEFAULTS,
  THEME_SHOCOTTE_TOKEN_IDS,
  type ShocotteTokenId,
} from './catalog-tokens';

export type { ThemeSlotId } from './catalog-slot-ids';
export {
  isKnownShocotteTokenId,
  LAYOUT_SHELL_HTML_CONSTRAINTS,
  SHOCOTTE_TOKEN_CSS_VARS,
  THEME_SHOCOTTE_TOKEN_DEFAULTS,
  THEME_SHOCOTTE_TOKEN_IDS,
};
export type { ShocotteTokenId, ThemePartSlotDefinition };

/** 初回実装範囲でサポートする部品 ID */
export type ThemePartId =
  | 'layout.shell'
  | 'page.home'
  | 'page.article-list'
  | 'page.article-detail'
  | 'page.static'
  | 'page.articles-hub'
  | 'page.form'
  | 'page.top'
  | MemberThemePartId
  | EcThemePartId;

/** 部品カタログ 1 エントリ */
export interface ThemePartDefinition {
  id: ThemePartId;
  /** 入力ディレクトリ内の HTML ファイル名 */
  inputFileName: string;
  /** テーマパッケージ内の出力パス（`web/src/themes/{slug}/` 相対） */
  outputPath: string;
  /** 生成される export 名（layout / page 用） */
  exportNameSuffix:
    | 'Layout'
    | 'HomePage'
    | 'ArticleListPage'
    | 'ArticleDetailPage'
    | 'StaticPage'
    | 'ArticlesHubPage'
    | 'FormPage'
    | 'TopPage'
    | 'MemberLoginPage'
    | 'MemberRegisterPage'
    | 'MemberForgotPasswordPage'
    | 'MemberResetPasswordPage'
    | 'MemberAccountPage'
    | 'EcProductListPage'
    | 'EcProductDetailPage'
    | 'EcCartPage'
    | 'EcCheckoutPage'
    | 'EcOrderCompletePage'
    | 'EcOrderHistoryPage'
    | 'EcOrderDetailPage';
  slots: ThemePartSlotDefinition[];
  /** 部品固有の HTML 制約（共通制約に加えて適用） */
  htmlConstraints: string[];
}

/** 全部品共通の HTML 入力制約 */
export const THEME_IMPORT_GLOBAL_CONSTRAINTS = [
  'スタイルは Tailwind クラスのみ（style 属性・<style> 禁止）',
  '公開サイトと同じ Tailwind に合わせる。プレビュー専用の別エンジン向けに書かない。色は data-shocotte-token と bg-accent 等',
  '動的データは HTML に直書きせず data-shocotte-slot（位置）と data-shocotte-bind（CMS 値）でマークする',
  'リストは data-shocotte-bind と data-shocotte-bind-href を使い、list-map コンテナ直下にテンプレ 1 件以上必須（記事: <li>/<article>、nav: <a> または <li>）。取込は先頭 1 件だけ残し 2 件目以降は捨てる',
  'user-menu / form-view 以外はデザイン HTML の構造・クラスを保持して取り込む（slot は位置マークのみ）。`user-menu` は外枠と内側 1 段の class を保持し SiteUserMenu を配線',
  '部品 HTML ファイルは変換後 themes/{slug}/ に残さない。公開 CSS の材料は cms-html-source.ts（取込の部品 HTML。描画しない）と cms-live-top-source.ts（反映時の今の管理 HTML。cms-html-source.ts は書き換えない）',
  '色・フォントは data-shocotte-token + data-shocotte-value。font-sans の先頭ファミリーが Google Fonts にあれば tokens.css のスタックと layout の stylesheet link で読む。太さは取込が font-data から付ける。layout に next/font は書かない。一覧に無い名前は読まず、取り込み結果の警告にする',
  ...POST_IMPORT_CONVERT_STRIP_CONSTRAINTS,
] as const;

/** page.home 向けの HTML 制約 */
export const PAGE_HOME_HTML_CONSTRAINTS = [
  '任意: data-shocotte-top-section="html|articles" を 2 枠そろえる（1 つでも付けたら両方必須）',
  'html 枠には data-shocotte-slot="top-html-body"、articles 枠には data-shocotte-slot="articles"',
  '運用者が書く塊は html 枠（top-html-body）の内側。公開されるのは CMS の bodyHtml',
  'html 枠直下の <section> は 1 要素 = 1 つの type: html 行（外側タグと class を残す）。ネスト <section> では行を増やさない',
  '直下に <section> が無い塊は html 1 行。直下で <section> とそれ以外が混在するときは、連続する非 <section> を 1 行にまとめ、<section> はそれぞれ独立行',
  'デザイン種名（Hero / Stats / Features / CTA）では枠も行も切らない',
  '中身を空にするとき、その見た目を枠の外に置いて穴埋めしない。置くと公開で二重になる',
  'html / articles 枠があるとき、置いてよい要素は両枠とそれを包むラッパーだけ。見出し・数値・カード・CTA などのページ本体を枠外に置かない。ヘッダー・フッターは layout.shell',
  'section.* bind と data-shocotte-top-section="hero" は無い',
  '枠が無い旧レイアウトは site-title / site-description / articles のまま取込める',
  "articles 枠の見出し・リードなど list-map 外の短い文言は data-shocotte-i18n-key + manifest strings 必須（lint）。「すべて見る」等の製品共有文言は主言語直書きで convert が t('ui.articles.viewAll') 等へ写す",
  'html 枠の中身にインライン SVG を書いてよい。script・javascript: URI・インラインイベントハンドラは禁止（lint で落とす）',
  'a / area の相対 href は取込時に CMS ルートへ直す（about.html → /about）。スキーム付き・# 始まり・/ 始まりは触らない。theme.import.meta.json の media に列挙した画像等は取込材料とし、公開 URL 化は CMS Media が担う（相対 src のまま渡す）',
] as const;

/** page.article-list 向けの HTML 制約 */
export const PAGE_ARTICLE_LIST_HTML_CONSTRAINTS = [
  '一覧の見出し・intro・SEO の運用正は CMS 固定ページ（親 slug articles）。テーマは list-map・見た目のみ',
  '任意: data-shocotte-slot="page-eyebrow"（CMS eyebrow）。空は非表示。ページごとに変えたい短い飾りはここ',
  '見出しは data-shocotte-slot="page-title"、intro は data-shocotte-slot="page-intro" で差し込み位置をマークする',
  '記事一覧は data-shocotte-slot="articles" で差し込み位置をマークする',
  'ページ送りは data-shocotte-slot="pagination" 必須（見た目 class は部品。内側は製品 PublicPagination。1 ページしか無いときは非表示）',
  '記事詳細リンクは data-shocotte-bind-href="article.slug"（取込が ?from=/articles を付ける）',
  'articleList.title / articleList.lead の data-shocotte-i18n-key は使わない（lint で拒否）',
  'ページ固有の短い飾りに articleList.badge 等の 3b を使わない（page-eyebrow を使う）。サイト全体で同じ飾りだけ 3b 可',
  "「続きを読む」等の製品共有文言は主言語で書き、convert が t('ui.articles.readMore') 等へ写す。manifest strings に載せない",
] as const;

/** page.article-detail 向けの HTML 制約 */
export const PAGE_ARTICLE_DETAIL_HTML_CONSTRAINTS = [
  '記事本文は data-shocotte-slot="article-body" で差し込み位置をマークする',
  '任意: data-shocotte-slot="article-back"（a。一覧へ戻る。href／文言は props backHref / backLabel。3b articleDetail.backToList は使わない）',
] as const;

/** page.static 向けの HTML 制約 */
export const PAGE_STATIC_HTML_CONSTRAINTS = [
  '見出しは data-shocotte-slot="static-title"（CMS title）。直書きやページ固有の i18n-key にしない',
  '任意: data-shocotte-slot="static-eyebrow"（CMS eyebrow）。空は非表示',
  '任意: data-shocotte-slot="static-lead"（CMS lead）。空は非表示',
  '任意: data-shocotte-slot="static-hero-media"（通常は img。CMS heroMediaUrl）。空は非表示',
  '任意: data-shocotte-slot="static-cta"（a。CMS ctaLabel+ctaHref）。どちらか空なら非表示',
  '固定ページ本文は data-shocotte-slot="static-body" で差し込み位置をマークする',
  'ページごとに変えたい短い飾り（書肆等）は static.badge 等の 3b に置かず static-eyebrow を使う',
] as const;

/** page.articles-hub 向けの HTML 制約 */
export const PAGE_ARTICLES_HUB_HTML_CONSTRAINTS = [
  'ハブの見出し・intro・SEO の運用正は CMS 固定ページ（page_type=articles）。テーマは list-map・見た目のみ',
  '任意: data-shocotte-slot="hub-eyebrow"（CMS eyebrow）。空は非表示。ページ固有の短い飾りは 3b 直書きにしない',
  '見出しは data-shocotte-slot="hub-title"、ハブ intro は data-shocotte-slot="hub-intro" で差し込み位置をマークする',
  '記事一覧は data-shocotte-slot="hub-articles" で差し込み位置をマークする',
  'ページ送りは data-shocotte-slot="pagination" 必須（見た目 class は部品。内側は製品 PublicPagination。1 ページしか無いときは非表示）',
  '記事詳細リンクは data-shocotte-bind-href="article.slug"（取込が ?from=/ハブslug を付ける）',
] as const;

/** page.form 向けの HTML 制約 */
export const PAGE_FORM_HTML_CONSTRAINTS = [
  '任意: data-shocotte-slot="form-eyebrow"（CMS eyebrow）。空は非表示。Contact 等のページ固有飾りは 3b／直書きにしない',
  '見出しは data-shocotte-slot="form-title"（CMS 固定ページの title）。直書きや i18n-key にしない',
  'フォーム intro は data-shocotte-slot="form-intro" で差し込み位置をマークする',
  'フォーム UI は data-shocotte-slot="form-view" で差し込み位置をマークする',
  'form-view のルートは取込後常に <form>（div / section でも付け替わる。class は残る）。プレビューも <form data-shocotte-slot="form-view"> で書く',
] as const;

/** page.top 向けの HTML 制約 */
export const PAGE_TOP_HTML_CONSTRAINTS = [
  'data-shocotte-top-mode="page" の領域に固定ページモード用スロット（top-page-*）を置く',
  'data-shocotte-top-mode="article" の領域に記事モード用スロット（top-article-*）を置く',
  'site_description モードは同テーマの HomePage に委譲する（この HTML ではマークしない）',
] as const;

/** 初回実装範囲の部品カタログ */
export const THEME_PART_CATALOG: readonly ThemePartDefinition[] = [
  {
    id: 'layout.shell',
    inputFileName: 'layout.shell.html',
    outputPath: 'layout.tsx',
    exportNameSuffix: 'Layout',
    slots: LAYOUT_SHELL_SLOTS,
    htmlConstraints: [...LAYOUT_SHELL_HTML_CONSTRAINTS],
  },
  {
    id: 'page.home',
    inputFileName: 'page.home.html',
    outputPath: 'pages/HomePage.tsx',
    exportNameSuffix: 'HomePage',
    slots: PAGE_HOME_SLOTS,
    htmlConstraints: [...PAGE_HOME_HTML_CONSTRAINTS],
  },
  {
    id: 'page.article-list',
    inputFileName: 'page.article-list.html',
    outputPath: 'pages/ArticleListPage.tsx',
    exportNameSuffix: 'ArticleListPage',
    slots: PAGE_ARTICLE_LIST_SLOTS,
    htmlConstraints: [...PAGE_ARTICLE_LIST_HTML_CONSTRAINTS],
  },
  {
    id: 'page.article-detail',
    inputFileName: 'page.article-detail.html',
    outputPath: 'pages/ArticleDetailPage.tsx',
    exportNameSuffix: 'ArticleDetailPage',
    slots: PAGE_ARTICLE_DETAIL_SLOTS,
    htmlConstraints: [...PAGE_ARTICLE_DETAIL_HTML_CONSTRAINTS],
  },
  {
    id: 'page.static',
    inputFileName: 'page.static.html',
    outputPath: 'pages/StaticPage.tsx',
    exportNameSuffix: 'StaticPage',
    slots: PAGE_STATIC_SLOTS,
    htmlConstraints: [...PAGE_STATIC_HTML_CONSTRAINTS],
  },
  {
    id: 'page.articles-hub',
    inputFileName: 'page.articles-hub.html',
    outputPath: 'pages/ArticlesHubPage.tsx',
    exportNameSuffix: 'ArticlesHubPage',
    slots: PAGE_ARTICLES_HUB_SLOTS,
    htmlConstraints: [...PAGE_ARTICLES_HUB_HTML_CONSTRAINTS],
  },
  {
    id: 'page.form',
    inputFileName: 'page.form.html',
    outputPath: 'pages/FormPage.tsx',
    exportNameSuffix: 'FormPage',
    slots: PAGE_FORM_SLOTS,
    htmlConstraints: [...PAGE_FORM_HTML_CONSTRAINTS],
  },
  {
    id: 'page.top',
    inputFileName: 'page.top.html',
    outputPath: 'pages/TopPage.tsx',
    exportNameSuffix: 'TopPage',
    slots: PAGE_TOP_SLOTS,
    htmlConstraints: [...PAGE_TOP_HTML_CONSTRAINTS],
  },
  ...MEMBER_THEME_PART_CATALOG,
  ...EC_THEME_PART_CATALOG,
] as const;

/** 部品 ID から定義を取得する */
export function getThemePartById(id: ThemePartId): ThemePartDefinition {
  const part = THEME_PART_CATALOG.find((entry) => entry.id === id);
  if (!part) {
    throw new Error(`Unknown theme part id: ${id}`);
  }
  return part;
}

/** 入力ファイル名から部品定義を取得する（未知は undefined） */
export function getThemePartByInputFileName(
  fileName: string,
): ThemePartDefinition | undefined {
  return THEME_PART_CATALOG.find((entry) => entry.inputFileName === fileName);
}

/** 部品に属するスロット ID 一覧 */
export function listSlotIdsForPart(partId: ThemePartId): ThemeSlotId[] {
  return getThemePartById(partId).slots.map((slot) => slot.id as ThemeSlotId);
}

/** 部品内の既知スロットか */
export function isKnownSlotForPart(
  partId: ThemePartId,
  slotId: string,
): slotId is ThemeSlotId {
  return listSlotIdsForPart(partId).includes(slotId as ThemeSlotId);
}

/** slug から Layout コンポーネント名を導出する（PascalCase + Layout） */
export function layoutExportNameFromSlug(slug: string): string {
  return `${pascalCaseFromSlug(slug)}Layout`;
}

/** slug から HomePage コンポーネント名を導出する */
export function homePageExportNameFromSlug(slug: string): string {
  return `${pascalCaseFromSlug(slug)}HomePage`;
}

/** slug から ArticleListPage コンポーネント名を導出する */
export function articleListPageExportNameFromSlug(slug: string): string {
  return `${pascalCaseFromSlug(slug)}ArticleListPage`;
}

/** slug から ArticleDetailPage コンポーネント名を導出する */
export function articleDetailPageExportNameFromSlug(slug: string): string {
  return `${pascalCaseFromSlug(slug)}ArticleDetailPage`;
}

/** slug から StaticPage コンポーネント名を導出する */
export function staticPageExportNameFromSlug(slug: string): string {
  return `${pascalCaseFromSlug(slug)}StaticPage`;
}

/** slug から ArticlesHubPage コンポーネント名を導出する */
export function articlesHubPageExportNameFromSlug(slug: string): string {
  return `${pascalCaseFromSlug(slug)}ArticlesHubPage`;
}

/** slug から FormPage コンポーネント名を導出する */
export function formPageExportNameFromSlug(slug: string): string {
  return `${pascalCaseFromSlug(slug)}FormPage`;
}

/** slug から FormView クライアントコンポーネント名を導出する */
export function formViewExportNameFromSlug(slug: string): string {
  return `${pascalCaseFromSlug(slug)}FormView`;
}

/** slug から TopPage コンポーネント名を導出する */
export function topPageExportNameFromSlug(slug: string): string {
  return `${pascalCaseFromSlug(slug)}TopPage`;
}

/**
 * theme-{{slug}} プレースホルダを実 slug のクラス名へ置換する
 *
 * @param text 制約・説明文
 * @param slug テーマ slug
 */
export function substituteThemeSlugInText(text: string, slug: string): string {
  return text.replaceAll('theme-{{slug}}', `theme-${slug}`);
}
