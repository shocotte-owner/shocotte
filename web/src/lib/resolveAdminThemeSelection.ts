import type { RegisteredTheme } from '@/lib/registeredThemesApi';

/**
 * 管理画面のテーマ選択: 保存済み slug をランタイム一覧に照合する
 *
 * @param savedValue DB 保存値
 * @param themes 登録済みテーマ API 一覧
 */
export function resolveAdminAppliedThemeSlug(
  savedValue: string,
  themes: readonly RegisteredTheme[],
): string {
  const saved = savedValue.trim();
  if (saved !== '' && themes.some((theme) => theme.slug === saved)) {
    return saved;
  }

  if (themes.some((theme) => theme.slug === 'default')) {
    return 'default';
  }

  return themes[0]?.slug ?? 'default';
}

/**
 * 管理画面のテーマ選択: ハイライト対象 slug を決める
 *
 * @param formValue フォーム上の active_theme
 * @param savedValue DB 保存値
 * @param themes 登録済みテーマ API 一覧
 */
export function resolveAdminThemeHighlightSlug(
  formValue: string,
  savedValue: string,
  themes: readonly RegisteredTheme[],
): {
  formSlug: string;
  savedSlug: string;
  appliedSlug: string;
  highlightSlug: string;
  dirty: boolean;
  savedSlugMissing: boolean;
} {
  const formSlug = formValue.trim();
  const savedSlug = savedValue.trim();
  const dirty = formSlug !== savedSlug;
  const savedSlugMissing =
    savedSlug !== '' && !themes.some((theme) => theme.slug === savedSlug);
  const appliedSlug = resolveAdminAppliedThemeSlug(savedValue, themes);
  const highlightSlug = dirty && formSlug !== '' ? formSlug : appliedSlug;

  return {
    formSlug,
    savedSlug,
    appliedSlug,
    highlightSlug,
    dirty,
    savedSlugMissing,
  };
}

const DEFAULT_THEME_SLUG = 'default';

/**
 * 削除したテーマがフォームまたは保存値なら default に戻す
 *
 * @param deletedSlug 削除した識別子
 * @param currentTheme フォーム上の active_theme
 * @param savedTheme 保存済み active_theme
 * @param activeThemeReset API が default に戻したか
 */
export function themeSelectionAfterDeletion(
  deletedSlug: string,
  currentTheme: string,
  savedTheme: string,
  activeThemeReset: boolean,
): { formSlug: string; savedSlug: string } | null {
  if (
    !activeThemeReset &&
    currentTheme !== deletedSlug &&
    savedTheme !== deletedSlug
  ) {
    return null;
  }

  return { formSlug: DEFAULT_THEME_SLUG, savedSlug: DEFAULT_THEME_SLUG };
}
