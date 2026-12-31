/** 認可の ability slug（Laravel の App\Enums\Ability と対応） */
export type Ability =
  | 'articles.manage'
  | 'pages.manage'
  | 'top.manage'
  | 'media.manage'
  | 'taxonomy.manage'
  | 'users.manage'
  | 'users.create'
  | 'users.update'
  | 'users.delete'
  | 'settings.manage'
  | 'audit.view'
  | 'inbox.view'
  | 'ec.catalog.manage'
  | 'ec.orders.manage'
  | 'ec.reports.view'
  | 'ec.settings.manage';

/** ユーザーのロール slug */
export type RoleSlug = 'admin' | 'editor' | 'customer';

/** 規約再同意の mandate 版 */
export interface MemberRegistrationLegalMandatedVersion {
  id: number;
  privacyHtml: string;
  termsHtml: string;
}

/** 認証済みユーザー情報 */
export interface AuthUser {
  id: number;
  name: string | null;
  email: string;
  role: RoleSlug;
  isSuperuser?: boolean;
  /** 割当ロール（roles.slug）が admin か。互換列 role とは別 */
  isAdminRole?: boolean;
  canAccessBackend: boolean;
  adminLocale?: string | null;
  resolvedAdminLocale?: string;
  memberRegistrationLegalReconsentRequired?: boolean;
  memberRegistrationLegalMandatedVersion?: MemberRegistrationLegalMandatedVersion | null;
}

/** セッション（ユーザーと ability 一覧） */
export interface Session {
  user: AuthUser | null;
  abilities: Ability[];
}

/** 管理 API の translatable フィールド Wire（公開多言語 OFF 時 string、ON 時 locale マップ） */
export type TranslatableWire = string | Record<string, string> | null;

/** フォームパーツ選択肢の Wire（単言語は配列、多言語は locale マップ） */
export type TranslatableOptionsWire =
  string[] | Record<string, string[]> | null;

/** フォーム内の translatable フィールド群（フィールドキー → locale マップ） */
export type TranslatableFieldMaps = Record<string, Record<string, string>>;

/** 記事一覧用の要約情報 */
export interface ArticleSummary {
  id: number;
  title: string;
  slug: string;
  excerpt: string | null;
  visibility: 'public' | 'member';
  publishedAt: string | null;
  categoryLabel: string;
  tagLabel: string;
}

/** 公開 SEO 用の任意フィールド */
export interface PublicSeoFields {
  metaTitle?: string | null;
  metaDescription?: string | null;
}

/** 記事詳細（本文を含む） */
export interface Article extends ArticleSummary, PublicSeoFields {
  body: string | null;
}

/** Laravel ページャのリンク 1 件 */
export interface PaginationLink {
  url: string | null;
  label: string;
  active: boolean;
}

/** ページネーション付き API レスポンス */
export interface Paginated<T> {
  data: T[];
  currentPage: number;
  lastPage: number;
  total: number;
  links: PaginationLink[];
}

/** 公開固定ページのデータ */
export interface PublicPageData extends PublicSeoFields {
  title: string;
  slug: string;
  /** タイトル上の短いラベル（無いときは null） */
  eyebrow: string | null;
  /** タイトル直下の短いリード（無いときは null） */
  lead: string | null;
  /** ヒーロー画像の公開 URL（無いときは null） */
  heroMediaUrl: string | null;
  /** ページ固有 CTA ラベル（無いときは null） */
  ctaLabel: string | null;
  /** ページ固有 CTA リンク（無いときは null） */
  ctaHref: string | null;
  body: string | null;
  visibility: 'public' | 'member';
  publishedAt: string | null;
}

/** 公開フォームページのデータ */
export interface PublicFormData extends PublicSeoFields {
  id: number;
  title: string;
  slug: string;
  eyebrow: string | null;
  body: string | null;
  successMessage: string;
  parts: FormPartWire[];
}

/** 管理・公開 API 共通のフォームパーツ Wire 形状（partType は Wire 用 slug） */
export type FormPartType =
  | 'input_text'
  | 'input_email'
  | 'input_number'
  | 'input_regex'
  | 'datepicker'
  | 'textarea'
  | 'radio'
  | 'checkbox';

/** フォームパーツの Wire 表現（公開 API・公開フォーム UI。locale 解決後は 1 値） */
export interface FormPartWire {
  fieldKey: string;
  partType: FormPartType;
  label: string;
  required: boolean;
  options: string[] | null;
  validationRegex?: string | null;
  /** datepicker のみ: 生年月日（未来日不可） */
  birthdate?: boolean;
}

/** 管理 API のフォームパーツ Wire（label / options は translatable） */
export interface AdminFormPartWire {
  fieldKey: string;
  partType: FormPartType;
  label: string | Record<string, string>;
  required: boolean;
  options: TranslatableOptionsWire;
  validationRegex?: string | null;
  birthdate?: boolean;
}

/** slug 解決 API の kind（PublicResolvedContentResource と 1:1） */
export type PublicContentKind = 'page' | 'articles_hub' | 'form';

/** 記事一覧ハブ payload（PublicResolvedContentResource articles_hub data） */
export interface PublicArticlesHubData extends PublicSeoFields {
  title: string;
  slug: string;
  eyebrow: string | null;
  introHtml: string;
  articles: Paginated<ArticleSummary>;
}

/** slug 解決結果（固定ページ） */
export type ResolvedPublicContentPage = {
  kind: 'page';
  data: PublicPageData;
};

/** slug 解決結果（記事一覧ハブ） */
export type ResolvedPublicContentArticlesHub = {
  kind: 'articles_hub';
  data: PublicArticlesHubData;
};

/** slug 解決結果（フォーム） */
export type ResolvedPublicContentForm = {
  kind: 'form';
  data: PublicFormData;
  canonicalPath: string;
};

/** slug 解決 API レスポンス（PublicResolvedContentResource と 1:1） */
export type ResolvedPublicContentResponse =
  | ResolvedPublicContentPage
  | ResolvedPublicContentArticlesHub
  | ResolvedPublicContentForm;

/** TOP ページ API の mode（PublicTopPageResource と 1:1） */
export type TopPageMode = 'sections' | 'page';

/** TOP ページ API の data 部分（PublicTopPageResource と 1:1） */
export interface TopPageApiData {
  siteName: string;
  siteDescription?: string;
  metaTitle?: string | null;
  metaDescription?: string | null;
  articles?: Paginated<ArticleSummary>;
  page?: PublicPageData;
}

/** 公開 TOP の HTML セクション */
export interface TopHtmlSection {
  id: string;
  type: 'html';
  bodyHtml: string;
}

/** 公開 TOP の記事一覧セクション */
export interface TopArticlesSection {
  id: string;
  type: 'articles';
  articles: Paginated<ArticleSummary>;
}

/** 公開 TOP セクション */
export type TopPublicSection = TopHtmlSection | TopArticlesSection;

/** TOP ページ API レスポンス（PublicTopPageResource と 1:1） */
export interface TopPageApiResponse {
  mode: TopPageMode;
  data: TopPageApiData;
  sections: TopPublicSection[];
}

/** 管理モジュール一覧 1 件（AdminModuleResource と 1:1） */
export interface AdminModuleWire {
  key: string;
  bundled: boolean;
  installed: boolean;
  enabled: boolean;
  archivePath: string | null;
  version: string | null;
}
