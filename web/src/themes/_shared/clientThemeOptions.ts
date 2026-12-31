import {
  REGISTERED_THEME_SLUGS,
  THEME_CATALOG,
} from './registry.catalog.generated';

/** 管理画面のテーマ選択肢（client/server 共通） */
export const themeSelectOptions = REGISTERED_THEME_SLUGS.map((slug) => ({
  slug,
  name: THEME_CATALOG[slug].name,
  description: THEME_CATALOG[slug].description,
}));
