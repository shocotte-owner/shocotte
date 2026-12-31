/**
 * 会員ページ部品の TSX / index 断片を生成する
 */
import { match } from 'ts-pattern';
import { getThemePartById } from './catalog';
import {
  MEMBER_THEME_PART_IDS,
  memberPageExportNameFromSlug,
  memberPagesPackageKey,
  type MemberThemePartId,
} from './catalog-member-parts';
import { buildThemePageI18nPreamble } from './emit-theme-i18n-preamble';
import { publicHrefImportLine } from './emit-theme-js-imports';

/**
 * JSX 本文をインデントする
 *
 * @param body JSX 本文
 * @param spaces 先頭スペース数
 */
function indentMemberJsxBody(body: string, spaces: number): string {
  const prefix = ' '.repeat(spaces);

  return body
    .split('\n')
    .map((line) => (line.length > 0 ? `${prefix}${line}` : line))
    .join('\n');
}

/**
 * 会員フォームコンポーネントの import 行
 *
 * @param partId 会員部品 ID
 */
function memberFormImportLine(partId: MemberThemePartId): string {
  return match(partId)
    .with(
      'page.member-login',
      () =>
        "import { MemberLoginForm } from '@/components/site/MemberLoginForm';",
    )
    .with(
      'page.member-register',
      () =>
        "import { MemberRegisterForm } from '@/components/site/MemberRegisterForm';",
    )
    .with(
      'page.member-forgot-password',
      () =>
        "import { MemberForgotPasswordForm } from '@/components/site/MemberForgotPasswordForm';",
    )
    .with(
      'page.member-reset-password',
      () =>
        "import { MemberResetPasswordForm } from '@/components/site/MemberResetPasswordForm';",
    )
    .with(
      'page.member-account',
      () =>
        "import { MemberAccountPage } from '@/components/site/MemberAccountPage';",
    )
    .exhaustive();
}

/**
 * 会員ページの JSDoc 説明
 *
 * @param partId 会員部品 ID
 */
function memberPageDocLabel(partId: MemberThemePartId): string {
  return match(partId)
    .with('page.member-login', () => '会員ログインページ')
    .with('page.member-register', () => '会員登録ページ')
    .with(
      'page.member-forgot-password',
      () => 'パスワード再設定メール送信ページ',
    )
    .with('page.member-reset-password', () => '新しいパスワード設定ページ')
    .with('page.member-account', () => '会員マイページ')
    .exhaustive();
}

/**
 * 会員ページ TSX ソースを生成する
 *
 * @param slug テーマ slug
 * @param partId 会員部品 ID
 * @param jsxBody 変換済み JSX
 */
export function buildMemberPageSource(
  slug: string,
  partId: MemberThemePartId,
  jsxBody: string,
): string {
  const exportName = memberPageExportNameFromSlug(slug, partId);
  const i18n = buildThemePageI18nPreamble(jsxBody, slug);
  const asyncKeyword = i18n.async ? 'async ' : '';
  const hrefImport = publicHrefImportLine(jsxBody);
  const hrefPrefix = hrefImport === '' ? '' : `\n${hrefImport}`;

  return `${memberFormImportLine(partId)}${hrefPrefix}${i18n.imports}
/** ${slug} テーマの${memberPageDocLabel(partId)} */
export ${asyncKeyword}function ${exportName}() {
${i18n.setup}  return (
${indentMemberJsxBody(jsxBody, 4)}
  );
}
`;
}

/** index.ts へ足す会員ページ断片 */
export interface MemberPagesIndexFragments {
  imports: string[];
  themeEntry: string | null;
}

/**
 * 提供された会員部品から index.ts の import / memberPages を組み立てる
 *
 * @param slug テーマ slug
 * @param convertedParts 変換済み部品（会員キーのみ見る）
 */
export function buildMemberPagesIndexFragments(
  slug: string,
  convertedParts: Partial<Record<MemberThemePartId, unknown>>,
): MemberPagesIndexFragments {
  const imports: string[] = [];
  const entries: string[] = [];

  for (const partId of MEMBER_THEME_PART_IDS) {
    if (convertedParts[partId] === undefined) {
      continue;
    }

    const exportName = memberPageExportNameFromSlug(slug, partId);
    const outputPath = getThemePartById(partId).outputPath.replace(
      /\.tsx$/,
      '',
    );
    imports.push(`import { ${exportName} } from './${outputPath}';`);
    entries.push(`${memberPagesPackageKey(partId)}: ${exportName}`);
  }

  if (entries.length === 0) {
    return { imports: [], themeEntry: null };
  }

  return {
    imports,
    themeEntry: `memberPages: {\n    ${entries.join(',\n    ')}\n  }`,
  };
}
