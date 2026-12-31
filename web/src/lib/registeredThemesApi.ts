import { apiGet, apiMutate } from '@/lib/browserClient/http';

/** 登録済みテーマ 1 件 */
export interface RegisteredTheme {
  slug: string;
  name: string;
  description: string;
  coversMember: boolean;
  coversEc: boolean;
  version: string;
  origin: 'builtin' | 'custom';
  /** TOP キャプチャ画像 URL（無ければ null） */
  previewTopUrl: string | null;
}

/** GET /api/admin/settings/registered-themes の応答 */
export interface RegisteredThemesResponse {
  themes: RegisteredTheme[];
}

/** DELETE /api/admin/settings/registered-themes/{slug} の応答 */
export interface RegisteredThemeDeleteResponse {
  activeThemeReset: boolean;
  reflectRequested?: boolean;
}

/**
 * 登録済みテーマ一覧 API を呼び出す
 */
export async function fetchRegisteredThemes(): Promise<RegisteredTheme[]> {
  const payload = await apiGet<RegisteredThemesResponse>(
    '/admin/settings/registered-themes',
  );

  return payload.themes ?? [];
}

/**
 * 登録済みテーマを削除する
 *
 * @param slug テーマ識別子
 */
export async function deleteRegisteredTheme(
  slug: string,
): Promise<RegisteredThemeDeleteResponse> {
  const payload = await apiMutate<RegisteredThemeDeleteResponse>(
    'DELETE',
    `/admin/settings/registered-themes/${encodeURIComponent(slug)}`,
  );

  return payload ?? { activeThemeReset: false };
}

/**
 * 識別子一覧を表示用に整形する
 *
 * @param themes 登録済みテーマ
 */
export function formatRegisteredThemeSlugList(
  themes: readonly RegisteredTheme[],
): string {
  if (themes.length === 0) {
    return '';
  }

  return themes.map((theme) => `${theme.slug}（${theme.name}）`).join('、');
}
