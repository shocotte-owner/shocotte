import { fetchSettings } from '@/lib/settings';
import type { ThemeEcPages } from '@/themes/_shared/contracts';
import { resolveTheme } from '@/themes/_shared/resolveTheme';

/** shop ルート用に解決済み ecPages コンポーネントを返す */
export async function resolveEcPage<K extends keyof ThemeEcPages>(
  key: K,
): Promise<ThemeEcPages[K]> {
  const settings = await fetchSettings();
  const theme = await resolveTheme(settings);
  return theme.ecPages[key];
}
