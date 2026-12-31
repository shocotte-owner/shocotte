import { fetchSettings } from '@/lib/settings';
import type { ThemeMemberPages } from '@/themes/_shared/contracts';
import { resolveTheme } from '@/themes/_shared/resolveTheme';

/** 会員ルート用に解決済み memberPages コンポーネントを返す */
export async function resolveMemberPage<K extends keyof ThemeMemberPages>(
  key: K,
): Promise<ThemeMemberPages[K]> {
  const settings = await fetchSettings();
  const theme = await resolveTheme(settings);
  return theme.memberPages[key];
}
