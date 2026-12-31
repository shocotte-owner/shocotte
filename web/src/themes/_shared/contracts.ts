import type { BreadcrumbItem } from '@/lib/breadcrumb';
import type { PublicEcCart } from '@/lib/ecCart';
import type { PublicEcCheckout } from '@/lib/ecCheckout';
import type { PublicEcMemberOrderSummary } from '@/lib/ecMemberOrders';
import type { PublicEcOrder } from '@/lib/ecOrder';
import type { PublicEcProduct } from '@/lib/ecProducts';
import type { PublicTranslateFn } from '@/lib/publicI18nHelpers';
import type { PublicI18nPayload } from '@/lib/publicI18nTypes';
import type { SiteSettings } from '@/lib/settings';
import type { SiteNavItem } from '@/lib/siteMetadata';
import type {
  Article,
  ArticleSummary,
  AuthUser,
  Paginated,
  PublicFormData,
  PublicPageData,
  Session,
  TopPublicSection,
} from '@/lib/types';
import type { ComponentType, ReactNode } from 'react';

/** テーマ slug（登録済み slug は registry.catalog の RegisteredThemeSlug） */
export type ThemeSlug = string;

/** 公開ナビ props（配置は theme Layout が決める） */
export interface SiteNavProps {
  items: SiteNavItem[];
  className?: string;
  linkClassName?: string;
  /** 現在ページと一致したリンクに付与する class */
  activeLinkClassName?: string;
  variant?: 'horizontal' | 'bottom';
  /** horizontal 時にプルダウンを上向きに開く（ヘッダー下端ナビ向け） */
  dropdownOpensUpward?: boolean;
}

/** 公開サイト認証メニュー props */
export interface SiteUserMenuProps {
  user: AuthUser | null;
  canAccessBackend: boolean;
  settings: SiteSettings;
  /**
   * PC（md+）でゲスト時に会員登録を出すか。
   * 取込は部品プレースホルダ有無で convert が渡す。省略時は出す（手書きテーマ）。
   * SP では常に出さない（ヘッダ崩れ防止）。
   */
  guestShowRegister?: boolean;
}

/** 公開サイトフッター props */
export interface SiteFooterProps {
  siteName: string;
  className?: string;
  descriptionHtml?: string | null;
  copyrightHtml?: string | null;
  linkColumnsJson?: string | null;
}

/** 会員ページ（ルート側で准入済み・props なし） */
export type MemberPageProps = Record<string, never>;

/** 公開サイト共通レイアウト props */
export interface SiteLayoutProps {
  children: ReactNode;
  session: Session;
  settings: SiteSettings;
  canAccessBackend: boolean;
  /** モジュールが注入するヘッダー追補（例: 言語切替） */
  headerExtras?: ReactNode;
  /**
   * パンくず items（layout.shell の breadcrumb スロット用）。
   * OFF／TOP／会員等は null。スロット無しテーマは未使用
   */
  breadcrumbItems?: BreadcrumbItem[] | null;
  frame: ThemeFrame;
}

/** トップページ props（セクション列。未指定は旧レイアウト） */
export interface HomePageProps {
  settings: SiteSettings;
  articles: Paginated<ArticleSummary>;
  sections?: TopPublicSection[];
}

/** TOP ページ props（API 解決結果） */
export interface TopPageProps {
  mode: 'sections' | 'page';
  siteName: string;
  siteDescription?: string;
  metaTitle?: string | null;
  metaDescription?: string | null;
  articles?: Paginated<ArticleSummary>;
  page?: PublicPageData;
  sections: TopPublicSection[];
}

/** 記事一覧 props（親 Page 由来の見出し・導入＋記事列） */
export interface ArticleListPageProps {
  title: string;
  slug: string;
  eyebrow?: string | null;
  introHtml: string;
  metaTitle?: string | null;
  metaDescription?: string | null;
  articles: Paginated<ArticleSummary>;
}

/** 記事詳細 props */
export interface ArticleDetailPageProps {
  article: Article;
  /** 一覧へ戻るリンク先（一覧／ハブ path、または親 /articles） */
  backHref: string;
  /** 戻りラベル（CMS Page title） */
  backLabel: string;
}

/** 固定ページ props */
export interface StaticPageProps {
  page: PublicPageData;
}

/** 記事一覧ハブ props */
export interface ArticlesHubProps {
  title: string;
  slug: string;
  eyebrow?: string | null;
  introHtml: string;
  metaTitle?: string | null;
  metaDescription?: string | null;
  articles: Paginated<ArticleSummary>;
}

/** フォームページ props */
export interface FormPageProps {
  form: PublicFormData;
}

/** テーマページコンポーネントの型エイリアス */
export type PageComponent<P> = ComponentType<P>;

/** テーマが提供可能なページコンポーネント */
export interface ThemePages {
  home: PageComponent<HomePageProps>;
  topPage: PageComponent<TopPageProps>;
  articleList: PageComponent<ArticleListPageProps>;
  articleDetail: PageComponent<ArticleDetailPageProps>;
  staticPage: PageComponent<StaticPageProps>;
  articlesHub: PageComponent<ArticlesHubProps>;
  formPage: PageComponent<FormPageProps>;
}

/** テーマが差し替え可能な frame（ナビ・ユーザメニュー等） */
export interface ThemeFrame {
  SiteNav: PageComponent<SiteNavProps>;
  SiteUserMenu: PageComponent<SiteUserMenuProps>;
  SiteFooter: PageComponent<SiteFooterProps>;
}

/** テーマが差し替え可能な会員ページ */
export interface ThemeMemberPages {
  login: PageComponent<MemberPageProps>;
  register: PageComponent<MemberPageProps>;
  forgotPassword: PageComponent<MemberPageProps>;
  resetPassword: PageComponent<MemberPageProps>;
  account: PageComponent<MemberPageProps>;
}

/** 公開 EC 商品一覧 props（ルートが data を渡す） */
export interface EcProductListPageProps {
  products: Paginated<PublicEcProduct>;
  q: string | null;
  title?: string;
  eyebrow?: string | null;
  introHtml?: string;
}

/** 公開 EC 商品詳細 props */
export interface EcProductDetailPageProps {
  product: PublicEcProduct;
  /** カタログへ戻る href（locale 付き。page／q を保持し得る） */
  backHref: string;
}

/** 公開カート props */
export interface EcCartPageProps {
  cart: PublicEcCart;
  /**
   * テーマ view 差し込み時は true。ページ枠・見出しを出さず本体だけにする
   * （部品 HTML 側のラッパー・見出しと二重にしない）
   */
  hideChrome?: boolean;
}

/** 公開チェックアウト props */
export interface EcCheckoutPageProps {
  checkout: PublicEcCheckout;
  /** テーマ view 差し込み時は true（カートと同契約） */
  hideChrome?: boolean;
}

/** 公開注文完了 props */
export interface EcOrderCompletePageProps {
  order: PublicEcOrder;
  locale: string;
  t: PublicTranslateFn;
  publicI18n: PublicI18nPayload;
  memberLoggedIn: boolean;
  showGuestRegister: boolean;
  /** テーマ view 差し込み時は true（カートと同契約） */
  hideChrome?: boolean;
}

/** 会員注文一覧 props */
export interface EcOrderHistoryPageProps {
  orders: Paginated<PublicEcMemberOrderSummary>;
  locale: string;
  t: PublicTranslateFn;
  publicI18n: PublicI18nPayload;
  /** テーマ view 差し込み時は true（カートと同契約） */
  hideChrome?: boolean;
  /** マイページから来たときだけ戻りリンク（`?from=account`） */
  from?: 'account' | null;
}

/** 会員注文詳細 props */
export interface EcOrderDetailPageProps {
  order: PublicEcOrder;
  locale: string;
  t: PublicTranslateFn;
  publicI18n: PublicI18nPayload;
  /** テーマ view 差し込み時は true（カートと同契約） */
  hideChrome?: boolean;
}

/** テーマが差し替え可能な EC 公開ページ（任意部品） */
export interface ThemeEcPages {
  productList: PageComponent<EcProductListPageProps>;
  productDetail: PageComponent<EcProductDetailPageProps>;
  cart: PageComponent<EcCartPageProps>;
  checkout: PageComponent<EcCheckoutPageProps>;
  orderComplete: PageComponent<EcOrderCompletePageProps>;
  orderHistory: PageComponent<EcOrderHistoryPageProps>;
  orderDetail: PageComponent<EcOrderDetailPageProps>;
}

/** テーマメタ情報 */
export interface ThemeMeta {
  name: string;
  description: string;
  version: string;
}

/** テーマパッケージ（pages / frame / memberPages / ecPages は Partial で部分上書き可） */
export interface ThemePackage {
  slug: ThemeSlug;
  meta: ThemeMeta;
  Layout: PageComponent<SiteLayoutProps>;
  /**
   * layout.shell に breadcrumb スロットがあるとき true。
   * 真ならパンくずは Layout が描画し、ページ側の withSiteBreadcrumb は出さない
   */
  breadcrumbInLayout?: boolean;
  pages: Partial<ThemePages>;
  frame?: Partial<ThemeFrame>;
  memberPages?: Partial<ThemeMemberPages>;
  ecPages?: Partial<ThemeEcPages>;
}

/** 解決済みテーマ（フォールバック適用後） */
export interface ResolvedTheme extends Omit<
  ThemePackage,
  'pages' | 'frame' | 'memberPages' | 'ecPages'
> {
  pages: ThemePages;
  frame: ThemeFrame;
  memberPages: ThemeMemberPages;
  ecPages: ThemeEcPages;
}
