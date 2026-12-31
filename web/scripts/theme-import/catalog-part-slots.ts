import { HEADER_EXTRAS_SLOT_DESCRIPTION } from './catalog-post-import-visual-contract';
import type { ThemeSlotExpansionMode } from './catalog-slot-expansion';

/** 部品内スロットの定義 */
export interface ThemePartSlotDefinition {
  id: string;
  /** テーマ制作者向けの説明（ブリーフ・マニュアル用） */
  description: string;
  /** 変換器の展開モード */
  expansion: ThemeSlotExpansionMode;
  /**
   * 動的差し込み用 JSX（component は要素全体、dynamic-inner は内側式、html-body は sanitizeHtml 変数名）
   * list-map はテンプレ無し時のフォールバック
   */
  jsxExpression: string;
  /** HTML 入力で必須か（未指定時は警告のみ） */
  requiredInInput?: boolean;
  /**
   * 真のときだけ要素を出す（任意パーツの空非表示。例: chrome.eyebrow）
   */
  omitWhenExpression?: string;
  /**
   * HTML 属性を JSX 式で上書き（例: href → chrome.ctaHref、src → chrome.heroMediaUrl）
   */
  jsxAttributeExpressions?: Readonly<Record<string, string>>;
}

export const LAYOUT_SHELL_SLOTS: ThemePartSlotDefinition[] = [
  {
    id: 'site-name',
    description:
      'サイト名（settings.siteName）。ロゴ等のマークアップは preserve',
    expansion: 'preserve',
    jsxExpression: '',
    requiredInInput: false,
  },
  {
    id: 'nav',
    description:
      'グローバルナビ（nav_items を ImportedSiteNav で描画。部品の nav class を保持。hidden+sm|md|lg:flex のとき製品が SP 用ハンバーガー＋ヘッダ下縦メニューを出す。link class は保持し取込後に shrink-0 と whitespace-nowrap。公開側が現在ページへ aria-current="page" を付ける。ログイン・会員登録・マイページなどセッション出し分けが要る会員導線は置かない。会員導線は user-menu）',
    expansion: 'list-map',
    jsxExpression: `{<ImportedSiteNav className="hidden items-center gap-8 md:flex" items={navItems} linkClassName="text-sm font-medium" />}`,
    requiredInInput: false,
  },
  {
    id: 'user-menu',
    description:
      'ログイン / 会員メニュー（header 内必須。外枠 shrink-0 と内側 1 段の class を保持。SiteUserMenu。PC はプレースホルダの会員登録有無、SP はログインのみ）',
    expansion: 'dynamic-inner',
    jsxExpression:
      '<SiteUserMenu user={session.user} canAccessBackend={canAccessBackend} settings={settings} guestShowRegister={true} />',
    requiredInInput: false,
  },
  {
    id: 'header-extras',
    description: HEADER_EXTRAS_SLOT_DESCRIPTION,
    expansion: 'dynamic-inner',
    jsxExpression: '{headerExtras}',
    requiredInInput: true,
  },
  {
    id: 'breadcrumb',
    description:
      'パンくず（任意。見た目 class は部品 HTML。items は props breadcrumbItems。SiteBreadcrumb が URL 追従。無し／手書きは製品 _shared 既定）',
    expansion: 'dynamic-inner',
    jsxExpression: '<SiteBreadcrumb items={breadcrumbItems} />',
    requiredInInput: false,
  },
  {
    id: 'children',
    description: 'ページ本文（Next children）',
    expansion: 'dynamic-inner',
    jsxExpression: '{children}',
    requiredInInput: true,
  },
  {
    id: 'footer',
    description: 'フッター（デザイン HTML を構造保持で取込）',
    expansion: 'preserve',
    jsxExpression: '',
    requiredInInput: false,
  },
  {
    id: 'footer-link-columns',
    description:
      'フッターリンク列（site_footer_link_columns を二重 list-map。ログイン・会員登録・マイページなどセッション出し分けが要る会員導線は置かない。会員導線は header の user-menu）',
    expansion: 'footer-columns-map',
    jsxExpression: `{footerLinkColumns.map((footerColumn) => (
    <div key={footerColumn.title}>
      <h3 className="text-sm font-semibold">{footerColumn.title}</h3>
      <ul>
        {footerColumn.links.map((footerLink) => (
          <li key={\`\${footerColumn.title}-\${footerLink.href}-\${footerLink.label}\`}>
            <a href={publicHref(footerLink.href, publicI18n)}>{footerLink.label}</a>
          </li>
        ))}
      </ul>
    </div>
  ))}`,
    requiredInInput: false,
  },
  {
    id: 'footer-link-column',
    description: 'フッターリンク列 1 列テンプレ（footer-link-columns 内の子）',
    expansion: 'preserve',
    jsxExpression: '',
    requiredInInput: false,
  },
];

export const PAGE_HOME_SLOTS: ThemePartSlotDefinition[] = [
  {
    id: 'site-title',
    description: 'トップのサイト名見出し（旧レイアウト互換）',
    expansion: 'dynamic-inner',
    jsxExpression: "{settings.siteName ?? 'Shocotte'}",
    requiredInInput: false,
  },
  {
    id: 'site-description',
    description: 'サイト説明文（旧レイアウト互換）',
    expansion: 'dynamic-inner',
    jsxExpression: "{settings.siteDescription ?? ''}",
    requiredInInput: false,
  },
  {
    id: 'articles',
    description: '記事一覧（セクション枠 articles 内、または旧レイアウト）',
    expansion: 'list-map',
    jsxExpression: `{articles.data.map((article) => (
    <Link key={article.id} href={publicHref(articleDetailHref(article.slug, listBackHref), publicI18n)} className="block">
      <span className="font-medium text-foreground">{article.title}</span>
    </Link>
  ))}`,
    requiredInInput: false,
  },
  {
    id: 'top-html-body',
    description: '通常 HTML セクションの本文',
    expansion: 'html-body',
    jsxExpression: 'bodyHtml',
    requiredInInput: false,
  },
];

export const PAGE_ARTICLE_DETAIL_SLOTS: ThemePartSlotDefinition[] = [
  {
    id: 'article-back',
    description:
      '一覧へ戻る（a。見た目 class は部品 HTML。href／文言は props backHref / backLabel。3b backToList は使わない）',
    expansion: 'dynamic-inner',
    jsxExpression: '← {backLabel}',
    requiredInInput: false,
    jsxAttributeExpressions: {
      href: 'backHref',
    },
  },
  {
    id: 'article-title',
    description: '記事タイトル見出し',
    expansion: 'dynamic-inner',
    jsxExpression: '{article.title}',
    requiredInInput: false,
  },
  {
    id: 'article-body',
    description: '記事本文（sanitizeHtml 済み bodyHtml を表示）',
    expansion: 'html-body',
    jsxExpression: 'bodyHtml',
    requiredInInput: false,
  },
];

export const PAGE_TOP_PAGE_MODE_SLOTS: ThemePartSlotDefinition[] = [
  {
    id: 'top-page-title',
    description: 'TOP 固定ページモードの見出し',
    expansion: 'dynamic-inner',
    jsxExpression: '{p.page.title}',
    requiredInInput: false,
  },
  {
    id: 'top-page-body',
    description:
      'TOP 固定ページモードの本文（sanitizeHtml 済み bodyHtml を表示）',
    expansion: 'html-body',
    jsxExpression: 'bodyHtml',
    requiredInInput: false,
  },
];

export const PAGE_TOP_ARTICLE_MODE_SLOTS: ThemePartSlotDefinition[] = [
  {
    id: 'top-article-title',
    description: 'TOP 記事モードの見出し',
    expansion: 'dynamic-inner',
    jsxExpression: '{p.article.title}',
    requiredInInput: false,
  },
  {
    id: 'top-article-body',
    description: 'TOP 記事モードの本文（sanitizeHtml 済み bodyHtml を表示）',
    expansion: 'html-body',
    jsxExpression: 'bodyHtml',
    requiredInInput: false,
  },
];

/** page.top 部品の全スロット（モード別領域で使い分ける） */
export const PAGE_TOP_SLOTS: ThemePartSlotDefinition[] = [
  ...PAGE_TOP_PAGE_MODE_SLOTS,
  ...PAGE_TOP_ARTICLE_MODE_SLOTS,
];
