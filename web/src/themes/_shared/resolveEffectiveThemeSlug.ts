import type { SiteSettings } from '@/lib/settings';

import { isRegisteredThemeSlug, type RegisteredThemeSlug } from './registry';

/**
 * SHOCOTTE_ALLOWED_THEMES をパース（未設定なら全 registry を許可）
 */
function parseAllowedThemes(
  isKnownThemeSlug: (slug: string) => boolean,
): RegisteredThemeSlug[] | null {
  const raw = process.env.SHOCOTTE_ALLOWED_THEMES?.trim();
  if (!raw) {
    return null;
  }

  return raw
    .split(',')
    .map((value) => value.trim())
    .filter(isKnownThemeSlug) as RegisteredThemeSlug[];
}

/** 旧 slug からの移行（studio → journal） */
const LEGACY_THEME_SLUGS: Record<string, string> = {
  studio: 'journal',
  'studio-dark': 'journal',
};

/** 設定値の slug を正規化する */
function normalizeThemeSlug(value: string): string {
  return LEGACY_THEME_SLUGS[value] ?? value;
}

/** slug が許可リストに含まれるか */
function isAllowed(
  slug: string,
  allowed: RegisteredThemeSlug[] | null,
  isKnownThemeSlug: (slug: string) => boolean,
): boolean {
  if (!isKnownThemeSlug(slug)) {
    return false;
  }

  if (!allowed) {
    return true;
  }

  return allowed.includes(slug as RegisteredThemeSlug);
}

/** 登録済みかつ許可された slug を返す（無効なら null） */
function pickIfAllowed(
  value: string,
  allowed: RegisteredThemeSlug[] | null,
  isKnownThemeSlug: (slug: string) => boolean,
): string | null {
  if (!isAllowed(value, allowed, isKnownThemeSlug)) {
    return null;
  }

  return value;
}

/** 許可リストからフォールバック用 slug を選ぶ */
function fallbackSlug(
  allowed: RegisteredThemeSlug[] | null,
): RegisteredThemeSlug {
  if (allowed?.length) {
    return allowed[0];
  }

  return 'default';
}

/**
 * 公開サイト向けに有効 slug を決定する
 *
 * @param settings サイト設定
 * @param extraSlugs ビルド時 registry 以外で登録済みとみなす slug
 */
export function resolveEffectiveThemeSlug(
  settings: SiteSettings,
  extraSlugs: readonly string[] = [],
): string {
  const isKnownThemeSlug = buildIsKnownThemeSlug(extraSlugs);

  const allowed = parseAllowedThemes(isKnownThemeSlug);

  const fromSettings = pickIfAllowed(
    normalizeThemeSlug(settings.activeTheme?.trim() ?? ''),
    allowed,
    isKnownThemeSlug,
  );
  if (fromSettings) {
    return fromSettings;
  }

  if (isAllowed('default', allowed, isKnownThemeSlug)) {
    return 'default';
  }

  return fallbackSlug(allowed);
}

/**
 * slug がビルド時 registry または extra slug に含まれるか
 *
 * @param extraSlugs
 */
function buildIsKnownThemeSlug(
  extraSlugs: readonly string[],
): (slug: string) => boolean {
  return (slug: string): boolean =>
    isRegisteredThemeSlug(slug) || extraSlugs.includes(slug);
}
