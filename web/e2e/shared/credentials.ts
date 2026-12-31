/**
 * E2E 用認証情報（DefaultUsersSeeder と一致。環境変数で上書き可）
 */
export const e2eCredentials = {
  admin: {
    email: process.env.E2E_ADMIN_EMAIL ?? 'admin@example.com',
    password: process.env.E2E_ADMIN_PASSWORD ?? 'password',
  },
  editor: {
    email: process.env.E2E_EDITOR_EMAIL ?? 'editor@example.com',
    password: process.env.E2E_EDITOR_PASSWORD ?? 'password',
  },
  member: {
    email: process.env.E2E_MEMBER_EMAIL ?? 'customer@example.com',
    // 会員パスワード方針（英字+数字）に合わせる。admin/editor の password とは別
    password: process.env.E2E_MEMBER_PASSWORD ?? 'password1',
  },
} as const;
