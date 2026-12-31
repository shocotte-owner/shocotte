import { importGeneratedThemeI18n } from '@/lib/themeI18nLoad.generated';
import { parseThemeI18nDictionary } from '@/lib/themeI18nResolve';
import type { ThemeI18nDictionary } from '@/lib/themeI18nTypes';

/**
 * テーマ slug の theme.i18n.json を動的 import する
 *
 * @param slug テーマ識別子
 */
export async function importThemeI18n(
  slug: string,
): Promise<ThemeI18nDictionary | null> {
  try {
    const dictionary = await importGeneratedThemeI18n(slug);
    if (dictionary === null) {
      return null;
    }

    return parseThemeI18nDictionary(dictionary);
  } catch {
    return null;
  }
}
