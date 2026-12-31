import 'server-only';

import type { SiteSettings } from '@/lib/settings';

import { discoverRuntimeThemeSlugs } from './discoverThemes.server';
import { resolveEffectiveThemeSlug as resolveWithExtraSlugs } from './resolveEffectiveThemeSlug';

/**
 * 公開サイト向けに有効 slug を決定する（ランタイム走査を含む）
 */
export function resolveEffectiveThemeSlug(settings: SiteSettings): string {
  return resolveWithExtraSlugs(settings, discoverRuntimeThemeSlugs());
}
