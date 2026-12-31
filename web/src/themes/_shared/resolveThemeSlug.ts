import type { SiteSettings } from '@/lib/settings';

import {
  isRegisteredThemeSlug,
  REGISTERED_THEME_SLUGS,
  type RegisteredThemeSlug,
} from './registry';

/**
 * SHOCOTTE_ALLOWED_THEMES をパース（未設定なら全 registry を許可）
 */
function parseAllowedThemes(): RegisteredThemeSlug[] | null {
  const raw = process.env.SHOCOTTE_ALLOWED_THEMES?.trim();
  if (!raw) {
    return null;
  }

  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(isRegisteredThemeSlug);
}

/** 旧 slug からの移行（studio → journal） */
const LEGACY_THEME_SLUGS: Record<string, RegisteredThemeSlug> = {
  studio: 'journal',
  'studio-dark': 'journal',
};

/** 設定値の slug を正規化する */
function normalizeThemeSlug(value: string): string {
  return LEGACY_THEME_SLUGS[value] ?? value;
}

/** slug が許可リストに含まれるか */
function isAllowed(
  slug: RegisteredThemeSlug,
  allowed: RegisteredThemeSlug[] | null,
): boolean {
  if (!allowed) {
    return isRegisteredThemeSlug(slug);
  }

  return allowed.includes(slug);
}

/** 登録済みかつ許可された slug を返す（無効なら null） */
function pickIfAllowed(
  value: string,
  allowed: RegisteredThemeSlug[] | null,
): RegisteredThemeSlug | null {
  if (!isRegisteredThemeSlug(value) || !isAllowed(value, allowed)) {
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
 * settings から有効 slug を決定（未設定・無効時は default）
 */
export function resolveThemeSlug(settings: SiteSettings): RegisteredThemeSlug {
  const allowed = parseAllowedThemes();

  const fromSettings = pickIfAllowed(
    normalizeThemeSlug(settings.activeTheme?.trim() ?? ''),
    allowed,
  );
  if (fromSettings) {
    return fromSettings;
  }

  if (isAllowed('default', allowed)) {
    return 'default';
  }

  return fallbackSlug(allowed);
}

/**
 * 管理画面などで選択可能な slug 一覧
 */
export function listSelectableThemes(): RegisteredThemeSlug[] {
  const allowed = parseAllowedThemes();
  return allowed ?? [...REGISTERED_THEME_SLUGS];
}
