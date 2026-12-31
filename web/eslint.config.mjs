import nextCoreWebVitals from 'eslint-config-next/core-web-vitals';
import nextTypescript from 'eslint-config-next/typescript';
import jsdoc from 'eslint-plugin-jsdoc';

/** Wire 契約: snake_case 識別子を TS 側で禁止（文字列リテラル値は対象外） */
const wireSnakeCaseRules = {
  '@typescript-eslint/naming-convention': [
    'error',
    {
      selector: 'typeProperty',
      format: ['camelCase', 'PascalCase'],
      leadingUnderscore: 'allow',
    },
  ],
  'no-restricted-syntax': [
    'error',
    {
      selector:
        'TSPropertySignature > Identifier[name=/^[a-z][a-z0-9]*_[a-z0-9_]*$/]',
      message:
        'Wire 型のプロパティ名は camelCase にしてください（snake_case 不可）',
    },
    {
      selector:
        'Property[key.type="Identifier"][key.name=/^[a-z][a-z0-9]*_[a-z0-9_]*$/]',
      message:
        'Wire オブジェクトキーは camelCase にしてください（snake_case 不可）',
    },
    {
      selector:
        'MemberExpression[computed=false] > Identifier[name=/^[a-z][a-z0-9]*_[a-z0-9_]*$/]',
      message:
        'Wire 型のプロパティアクセスは camelCase にしてください（snake_case 不可）',
    },
  ],
};

/** Server Component から直接 import される client エントリのみ 'use client' 可（TS71007 回避） */
const clientEntryComponents = [
  'src/components/admin/AdminShell.tsx',
  'src/components/admin/AdminLoginForm.tsx',
  'src/components/admin/AdminLoginPageClient.tsx',
  'src/components/admin/AdminNotFoundRedirect.tsx',
  'src/components/oauth/OAuthAuthorizePageClient.tsx',
  'src/components/admin/AdminBasePathProvider.tsx',
  'src/components/admin/ui/AdminButton.tsx',
  'src/components/admin/ui/AdminIconAction.tsx',
  'src/components/admin/PageForm.tsx',
  'src/components/admin/ArticleForm.tsx',
  'src/components/site/PublicFormClient.tsx',
  'src/components/site/EcAddToCartClient.tsx',
  'src/components/site/PublicEcProductCarousel.tsx',
  'src/components/site/EcCartPageClient.tsx',
  'src/components/site/EcCheckoutPageClient.tsx',
  'src/modules/ec/EcHubPageClient.tsx',
  'src/modules/ec/EcMailPageClient.tsx',
  'src/modules/ec/EcProductsPageClient.tsx',
  'src/modules/ec/EcProductFormPageClient.tsx',
  'src/modules/ec/EcOrdersPageClient.tsx',
  'src/modules/ec/EcReportsPageClient.tsx',
  'src/modules/ec/EcOrderDetailPageClient.tsx',
  'src/modules/ec/EcOrderDocumentPrintPageClient.tsx',
  'src/modules/ec/PublicEcOrderDocumentPrintButton.tsx',
  'src/modules/ec/EcOrderCompleteGuestRegisterPanel.tsx',
  'src/modules/ec/EcShippingProfilePageClient.tsx',
  'src/modules/ec/EcSiteFrame.tsx',
  'src/modules/ec/EcPageClient.tsx',
  'src/modules/rbac/RbacPageClient.tsx',
  'src/components/site/SiteNav.tsx',
  'src/components/site/SiteAdminFab.tsx',
  'src/components/site/MemberBackendSessionNotice.tsx',
  'src/components/PublicFlashHost.tsx',
  'src/components/CanonicalHostRedirect.tsx',
  'src/components/SiteUserMenu.tsx',
  'src/components/site/MemberLoginForm.tsx',
  'src/components/site/MemberRegisterForm.tsx',
  'src/components/site/MemberForgotPasswordForm.tsx',
  'src/components/site/MemberResetPasswordForm.tsx',
  'src/components/site/MemberAccountPage.tsx',
  'src/components/site/LocalizedPublicLink.tsx',
  'src/components/site/PublicI18nProviderShell.tsx',
  'src/components/site/PublicLanguageSwitcher.tsx',
  'src/themes/_shared/breadcrumb/SiteBreadcrumb.tsx',
  'src/themes/_shared/ThemePreviewInteractionGuard.tsx',
];

const useClientBoundaryRule = {
  selector: 'ExpressionStatement[directive="use client"]',
  message:
    "'use client' は Server Component から直接 import される client エントリのみに付けてください。子コンポーネントでは不要（関数 props で TS71007 になる）。許可一覧は eslint.config.mjs の clientEntryComponents を参照",
};

const eslintConfig = [
  {
    ignores: [
      '.next/**',
      '.tmp/**',
      '.shocotte-releases/**',
      'node_modules/**',
      'e2e/**',
      'playwright.config.ts',
      'playwright-report/**',
      'test-results/**',
      'src/themes/_shared/registry.generated.ts',
      'src/themes/_shared/registry.catalog.generated.ts',
      'src/themes/_shared/registry.loaders.generated.ts',
    ],
  },
  ...nextCoreWebVitals,
  ...nextTypescript,
  {
    plugins: { jsdoc },
    rules: {
      'jsdoc/require-jsdoc': [
        'error',
        {
          require: {
            FunctionDeclaration: true,
            MethodDefinition: true,
            ClassDeclaration: true,
            ArrowFunctionExpression: true,
            FunctionExpression: true,
          },
          contexts: [
            'TSInterfaceDeclaration',
            'TSTypeAliasDeclaration',
            'CallExpression[callee.name="it"] > ArrowFunctionExpression',
          ],
        },
      ],
      'jsdoc/require-description': [
        'error',
        {
          contexts: [
            'TSInterfaceDeclaration',
            'TSTypeAliasDeclaration',
            'FunctionDeclaration',
            'MethodDefinition',
            'ClassDeclaration',
            'ArrowFunctionExpression',
            'FunctionExpression',
          ],
        },
      ],
      'jsdoc/no-blank-blocks': 'error',
      'jsdoc/no-blank-block-descriptions': 'error',
      complexity: ['error', 10],
      'max-depth': ['error', 4],
      'max-lines-per-function': [
        'error',
        { max: 100, skipBlankLines: true, skipComments: true },
      ],
      'max-lines': [
        'error',
        { max: 300, skipBlankLines: true, skipComments: true },
      ],
      'react-hooks/set-state-in-effect': 'off',
    },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    rules: wireSnakeCaseRules,
  },
  {
    files: ['src/components/**/*.tsx', 'src/modules/**/*.{ts,tsx}'],
    ignores: clientEntryComponents,
    rules: {
      'no-restricted-syntax': ['error', useClientBoundaryRule],
    },
  },
  {
    // HTML 取込で生成したテーマ（corp / e2e-import 等）。手書きの _shared / default / journal は対象外
    files: ['src/themes/**/*.{ts,tsx}'],
    ignores: [
      'src/themes/_shared/**',
      'src/themes/default/**',
      'src/themes/journal/**',
    ],
    rules: {
      complexity: 'off',
      'max-lines': 'off',
      'max-lines-per-function': 'off',
      '@next/next/no-html-link-for-pages': 'off',
      '@next/next/no-img-element': 'off',
      // 取込 emit の Google Fonts は <link> が正しい（next/font にしない）
      '@next/next/no-page-custom-font': 'off',
    },
  },
  {
    files: ['scripts/test/**/*.test.ts'],
    rules: {
      // Prettier が it 名直後のインライン JSDoc を畳むため、it 直前のブロック JSDoc で契約する
      'jsdoc/require-jsdoc': [
        'error',
        {
          require: {
            FunctionDeclaration: true,
          },
          contexts: ['FunctionDeclaration', 'CallExpression[callee.name="it"]'],
        },
      ],
      'jsdoc/require-description': [
        'error',
        {
          contexts: ['FunctionDeclaration', 'CallExpression[callee.name="it"]'],
        },
      ],
    },
  },
];

export default eslintConfig;
