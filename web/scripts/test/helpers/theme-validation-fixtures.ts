import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { testFixturesDir, WEB_ROOT } from './paths';

/** 登録済みテーマのルート（web/src/themes） */
export const THEMES_DIR = join(WEB_ROOT, 'src/themes');

/**
 * theme-validation 用 layout フィクスチャを読む
 *
 * @param name フィクスチャファイル名
 */
export function readThemeValidationLayoutFixture(name: string): string {
  return readFileSync(join(testFixturesDir('theme-validation'), name), 'utf8');
}
