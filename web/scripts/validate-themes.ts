/**
 * テーマパッケージの契約違反をビルド前に検出する。
 * npm run prebuild から generate の後に実行される。
 */
import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  RESERVED_SLUGS,
  ThemeValidationError,
  validateAllThemes,
} from './themeValidation';

const WEB_ROOT = resolve(import.meta.dirname, '..');
const THEMES_DIR = resolve(WEB_ROOT, 'src/themes');

const violations = validateAllThemes(THEMES_DIR);

if (violations.length > 0) {
  throw new ThemeValidationError(violations);
}

const slugs = readdirSync(THEMES_DIR, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .filter((name) => !RESERVED_SLUGS.has(name))
  .sort();

console.log(`Validated ${slugs.length} theme(s): ${slugs.join(', ')}`);
