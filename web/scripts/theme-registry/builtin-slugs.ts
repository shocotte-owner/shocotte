/** 製品同梱テーマ識別子（App\Support\ThemeBuiltinSlugs と整合） */
export const BUILTIN_THEME_SLUGS = ['default', 'journal'] as const;

/** 同梱テーマ識別子か */
export function isBuiltinThemeSlug(slug: string): boolean {
  return (BUILTIN_THEME_SLUGS as readonly string[]).includes(slug);
}
