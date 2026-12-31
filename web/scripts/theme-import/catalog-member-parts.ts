/**
 * 会員ページ部品（任意。page.form と同型の form-view）
 */
import { match } from 'ts-pattern';
import type { ThemePartSlotDefinition } from './catalog-part-slots';
import { pascalCaseFromSlug } from './catalog-slug';

/** 会員ページ部品 ID */
export type MemberThemePartId =
  | 'page.member-login'
  | 'page.member-register'
  | 'page.member-forgot-password'
  | 'page.member-reset-password'
  | 'page.member-account';

/** 会員部品のカタログ順 */
export const MEMBER_THEME_PART_IDS: readonly MemberThemePartId[] = [
  'page.member-login',
  'page.member-register',
  'page.member-forgot-password',
  'page.member-reset-password',
  'page.member-account',
];

/** 会員部品向けの HTML 制約 */
export const PAGE_MEMBER_HTML_CONSTRAINTS = [
  '任意部品。無くても取込は成功し、公開では製品既定の会員ページになる',
  'フォーム UI は data-shocotte-slot="form-view" で差し込み位置をマークする（中は空でよい）',
  '見出しとラッパー class は部品 HTML に書く。ラッパーは <div>（<form> 禁止。内側の会員フォームが既に <form> を持つ）',
  'form-view の内側にログイン API・セッション判定・パスワード検証を書かない',
  'form-part-row / list-map / CMS 本文で会員フォームを組み立てない',
] as const;

/** マイページ部品の追加制約 */
export const PAGE_MEMBER_ACCOUNT_HTML_CONSTRAINTS = [
  'プロフィール・パスワード変更・ログイン履歴は部品 HTML の list-map にしない。form-view に既存のマイページが入る',
] as const;

/**
 * 会員部品の form-view スロット定義を返す
 *
 * @param jsxExpression 差し込む既存コンポーネント
 */
function memberFormViewSlots(jsxExpression: string): ThemePartSlotDefinition[] {
  return [
    {
      id: 'form-view',
      description:
        '会員フォームの差し込み位置。内側は既存コンポーネント。見出しとラッパーは部品 HTML に残す',
      expansion: 'dynamic-inner',
      jsxExpression,
      requiredInInput: true,
    },
  ];
}

/** 会員ページ部品カタログ */
export const MEMBER_THEME_PART_CATALOG = [
  {
    id: 'page.member-login' as const,
    inputFileName: 'page.member-login.html',
    outputPath: 'pages/MemberLoginPage.tsx',
    exportNameSuffix: 'MemberLoginPage' as const,
    slots: memberFormViewSlots('<MemberLoginForm hideTitle />'),
    htmlConstraints: [...PAGE_MEMBER_HTML_CONSTRAINTS],
  },
  {
    id: 'page.member-register' as const,
    inputFileName: 'page.member-register.html',
    outputPath: 'pages/MemberRegisterPage.tsx',
    exportNameSuffix: 'MemberRegisterPage' as const,
    slots: memberFormViewSlots('<MemberRegisterForm hideTitle />'),
    htmlConstraints: [...PAGE_MEMBER_HTML_CONSTRAINTS],
  },
  {
    id: 'page.member-forgot-password' as const,
    inputFileName: 'page.member-forgot-password.html',
    outputPath: 'pages/MemberForgotPasswordPage.tsx',
    exportNameSuffix: 'MemberForgotPasswordPage' as const,
    slots: memberFormViewSlots('<MemberForgotPasswordForm hideTitle />'),
    htmlConstraints: [...PAGE_MEMBER_HTML_CONSTRAINTS],
  },
  {
    id: 'page.member-reset-password' as const,
    inputFileName: 'page.member-reset-password.html',
    outputPath: 'pages/MemberResetPasswordPage.tsx',
    exportNameSuffix: 'MemberResetPasswordPage' as const,
    slots: memberFormViewSlots('<MemberResetPasswordForm hideTitle />'),
    htmlConstraints: [...PAGE_MEMBER_HTML_CONSTRAINTS],
  },
  {
    id: 'page.member-account' as const,
    inputFileName: 'page.member-account.html',
    outputPath: 'pages/MemberAccountPage.tsx',
    exportNameSuffix: 'MemberAccountPage' as const,
    slots: memberFormViewSlots('<MemberAccountPage hideTitle />'),
    htmlConstraints: [
      ...PAGE_MEMBER_HTML_CONSTRAINTS,
      ...PAGE_MEMBER_ACCOUNT_HTML_CONSTRAINTS,
    ],
  },
];

/**
 * 会員ページ部品 ID か
 *
 * @param id 部品 ID
 */
export function isMemberThemePartId(id: string): id is MemberThemePartId {
  return (MEMBER_THEME_PART_IDS as readonly string[]).includes(id);
}

/**
 * slug から会員ページコンポーネント名を導出する
 *
 * @param slug テーマ slug
 * @param partId 会員部品 ID
 */
export function memberPageExportNameFromSlug(
  slug: string,
  partId: MemberThemePartId,
): string {
  const suffix = match(partId)
    .with('page.member-login', () => 'MemberLoginPage')
    .with('page.member-register', () => 'MemberRegisterPage')
    .with('page.member-forgot-password', () => 'MemberForgotPasswordPage')
    .with('page.member-reset-password', () => 'MemberResetPasswordPage')
    .with('page.member-account', () => 'MemberAccountPage')
    .exhaustive();

  return `${pascalCaseFromSlug(slug)}${suffix}`;
}

/**
 * ThemePackage.memberPages のキー
 *
 * @param partId 会員部品 ID
 */
export function memberPagesPackageKey(
  partId: MemberThemePartId,
): 'login' | 'register' | 'forgotPassword' | 'resetPassword' | 'account' {
  return match(partId)
    .with('page.member-login', () => 'login' as const)
    .with('page.member-register', () => 'register' as const)
    .with('page.member-forgot-password', () => 'forgotPassword' as const)
    .with('page.member-reset-password', () => 'resetPassword' as const)
    .with('page.member-account', () => 'account' as const)
    .exhaustive();
}
