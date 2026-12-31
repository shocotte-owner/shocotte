import type { SiteSettings } from '@/lib/settings';
import type { ResolvedTheme } from './contracts';
import { loadThemePackage } from './loadThemePackage.server';
import {
  resolvedEcPages,
  resolvedFrame,
  resolvedMemberPages,
  resolvedPages,
} from './mergeResolvedTheme';
import { resolveEffectiveThemeSlug } from './resolveEffectiveThemeSlug.server';

export { listSelectableThemes, resolveThemeSlug } from './resolveThemeSlug';

/**
 * テーマパッケージを解決し、未指定ページは _shared デフォルトにフォールバック
 */
export async function resolveTheme(
  settings: SiteSettings,
): Promise<ResolvedTheme> {
  const slug = resolveEffectiveThemeSlug(settings);
  const pkg = await loadThemePackage(slug);

  return {
    ...pkg,
    slug,
    pages: resolvedPages(pkg.pages),
    frame: resolvedFrame(pkg.frame),
    memberPages: resolvedMemberPages(pkg.memberPages),
    ecPages: resolvedEcPages(pkg.ecPages),
  };
}
