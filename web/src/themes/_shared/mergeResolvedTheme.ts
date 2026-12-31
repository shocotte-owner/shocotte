import type {
  ThemeEcPages,
  ThemeFrame,
  ThemeMemberPages,
  ThemePackage,
  ThemePages,
} from './contracts';
import { defaultEcPages } from './ec';
import { defaultFrame } from './frame';
import { defaultMemberPages } from './member';
import { defaultPages } from './pages';

/** テーマ pages を _shared 既定で埋める */
export function resolvedPages(pages: ThemePackage['pages']): ThemePages {
  return {
    home: pages.home ?? defaultPages.home,
    topPage: pages.topPage ?? defaultPages.topPage,
    articleList: pages.articleList ?? defaultPages.articleList,
    articleDetail: pages.articleDetail ?? defaultPages.articleDetail,
    staticPage: pages.staticPage ?? defaultPages.staticPage,
    articlesHub: pages.articlesHub ?? defaultPages.articlesHub,
    formPage: pages.formPage ?? defaultPages.formPage,
  };
}

/** テーマ frame を _shared 既定で埋める */
export function resolvedFrame(frame?: Partial<ThemeFrame>): ThemeFrame {
  return {
    SiteNav: frame?.SiteNav ?? defaultFrame.SiteNav,
    SiteUserMenu: frame?.SiteUserMenu ?? defaultFrame.SiteUserMenu,
    SiteFooter: frame?.SiteFooter ?? defaultFrame.SiteFooter,
  };
}

/** 会員ページ 1 件を _shared 既定で埋める */
function mergeMemberPage<K extends keyof ThemeMemberPages>(
  memberPages: Partial<ThemeMemberPages> | undefined,
  key: K,
): ThemeMemberPages[K] {
  return memberPages?.[key] ?? defaultMemberPages[key];
}

/** テーマ memberPages を _shared 既定で埋める */
export function resolvedMemberPages(
  memberPages?: Partial<ThemeMemberPages>,
): ThemeMemberPages {
  return {
    login: mergeMemberPage(memberPages, 'login'),
    register: mergeMemberPage(memberPages, 'register'),
    forgotPassword: mergeMemberPage(memberPages, 'forgotPassword'),
    resetPassword: mergeMemberPage(memberPages, 'resetPassword'),
    account: mergeMemberPage(memberPages, 'account'),
  };
}

/** EC ページ 1 件を製品既定で埋める */
function mergeEcPage<K extends keyof ThemeEcPages>(
  ecPages: Partial<ThemeEcPages> | undefined,
  key: K,
): ThemeEcPages[K] {
  return ecPages?.[key] ?? defaultEcPages[key];
}

/** テーマ ecPages を製品既定で埋める */
export function resolvedEcPages(ecPages?: Partial<ThemeEcPages>): ThemeEcPages {
  return {
    productList: mergeEcPage(ecPages, 'productList'),
    productDetail: mergeEcPage(ecPages, 'productDetail'),
    cart: mergeEcPage(ecPages, 'cart'),
    checkout: mergeEcPage(ecPages, 'checkout'),
    orderComplete: mergeEcPage(ecPages, 'orderComplete'),
    orderHistory: mergeEcPage(ecPages, 'orderHistory'),
    orderDetail: mergeEcPage(ecPages, 'orderDetail'),
  };
}
