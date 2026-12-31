/** client / server 共通のテーマカタログ（動的 import を含まない） */
export {
  REGISTERED_THEME_SLUGS,
  THEME_CATALOG,
  isRegisteredThemeSlug,
  type RegisteredThemeSlug,
} from './registry.catalog.generated';

/** @deprecated RegisteredThemeSlug を使用。後方互換のエイリアス */
export type { RegisteredThemeSlug as ThemeSlug } from './registry.catalog.generated';
