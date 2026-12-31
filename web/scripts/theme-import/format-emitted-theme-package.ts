/**
 * 取込 emit 直後にテーマディレクトリを Prettier する（`make check-web` と同形）
 *
 * 整形できない生成物は取込を失敗させる
 */
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';

const requireFromHere = createRequire(import.meta.url);

/**
 * prettier CLI の絶対パスを解決する（未導入なら例外）
 */
function resolvePrettierCliPath(): string {
  return requireFromHere.resolve('prettier/bin/prettier.cjs');
}

/**
 * emit 済みテーマディレクトリを Prettier で書き換える
 *
 * `web/.prettierrc.json` と organize-imports プラグインを使う（cwd は web ルート）。
 * prettier 未導入・設定なし・実行失敗は例外として呼出元へ返す
 *
 * @param themeDir テーマ絶対パス（例: web/src/themes/{slug}）
 * @param webRoot  web パッケージルート（`.prettierrc.json` と node_modules があるディレクトリ）
 */
export function formatEmittedThemePackage(
  themeDir: string,
  webRoot: string,
): void {
  const prettierCli = resolvePrettierCliPath();

  const configPath = resolve(webRoot, '.prettierrc.json');
  if (!existsSync(configPath)) {
    throw new Error('Theme import requires the Web Prettier configuration.');
  }

  execFileSync(
    process.execPath,
    [prettierCli, '--write', '--config', configPath, themeDir],
    {
      cwd: webRoot,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    },
  );
}
