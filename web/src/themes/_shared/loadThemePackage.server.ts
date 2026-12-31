import 'server-only';

import type { ThemePackage } from './contracts';
import { isRegisteredThemeSlug } from './registry';
import { loadTheme } from './registry.loaders.generated';

/**
 * テーマパッケージをビルド時registryから読み込む
 *
 * @param slug テーマ識別子
 */
export async function loadThemePackage(slug: string): Promise<ThemePackage> {
  if (isRegisteredThemeSlug(slug)) {
    return loadTheme(slug);
  }

  return loadTheme('default');
}
