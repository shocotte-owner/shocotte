/**
 * 本番ビルドの CSS に、取込テーマの cms-html-source.ts と cms-live-top-source.ts の class が含まれるか確認する
 *
 * npm run build の postbuild から実行する。内蔵テーマは対象外。
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { collectBuiltCssClassViolations } from './theme-render-classes';

const WEB_ROOT = resolve(import.meta.dirname, '..');
const THEMES_DIR = resolve(WEB_ROOT, 'src/themes');
const CSS_DIR = resolve(WEB_ROOT, '.next/static/css');

const cssFiles = readdirSync(CSS_DIR).filter((name) => name.endsWith('.css'));
if (cssFiles.length === 0) {
  throw new Error(`No built CSS in ${CSS_DIR}`);
}

const css = cssFiles
  .map((name) => readFileSync(join(CSS_DIR, name), 'utf8'))
  .join('\n');
const violations = collectBuiltCssClassViolations(THEMES_DIR, css);

if (violations.length > 0) {
  throw new Error(violations.join('\n'));
}

console.log(
  `Verified imported theme classes in ${cssFiles.length} built CSS file(s)`,
);
