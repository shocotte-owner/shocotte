/** Next.js／プロキシ固定ルートと競合する予約 slug（割当・resolve 共通） */
export const RESERVED_PUBLIC_SLUGS = new Set([
  'admin',
  'member',
  'articles',
  'forms',
  'shop',
  'api',
  'resolve',
  'storage',
  'sanctum',
  'mcp',
  'oauth',
  '_next',
]);

/** 公開 slug が予約語か */
export function isReservedPublicSlug(slug: string): boolean {
  return RESERVED_PUBLIC_SLUGS.has(slug.toLowerCase());
}
