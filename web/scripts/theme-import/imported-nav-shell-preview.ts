/**
 * 取込後 nav shell CSS をプレビューへ載せるための読み取り
 *
 * 公開サイトの材料は `web/src/themes/_shared/frame/importedNavShell.css` のみ。
 * プレビュー（例: localhost:8081）も同じファイル内容を使う。複製しない。
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/** MCP / ブリーフで指すリソース URI */
export const IMPORTED_NAV_SHELL_CSS_URI =
  'shocotte://theme/imported-nav-shell.css';

/**
 * 公開 CSS ファイルの絶対パス
 */
export function resolveImportedNavShellCssPath(): string {
  return join(
    dirname(fileURLToPath(import.meta.url)),
    '../../src/themes/_shared/frame/importedNavShell.css',
  );
}

/**
 * 公開と同じ nav shell CSS 本文を返す
 */
export function readImportedNavShellCss(): string {
  return readFileSync(resolveImportedNavShellCssPath(), 'utf8');
}

/**
 * プレビュー HTML にそのまま差し込める style タグ
 */
export function buildImportedNavShellPreviewStyleTag(): string {
  const css = readImportedNavShellCss().trim();

  return `<style data-shocotte-imported-nav-shell>\n${css}\n</style>`;
}

/** ブリーフ・MCP 向け手順（デザイン味の禁止は書かない） */
export const IMPORTED_NAV_SHELL_PREVIEW_INSTRUCTIONS = [
  `プレビュー（例: localhost:8081）の HTML に、公開と同じ nav shell CSS を含める。内容は MCP リソース \`${IMPORTED_NAV_SHELL_CSS_URI}\`（公開の importedNavShell.css と同一）`,
  'プレビュー専用の別 CSS でヘッダ flex を上書きしない。style タグは `data-shocotte-imported-nav-shell` を付けて差し込んでよい',
] as const;
