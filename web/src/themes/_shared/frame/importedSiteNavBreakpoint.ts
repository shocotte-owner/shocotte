/**
 * 取込ナビが狭幅で hidden のとき、モバイル用トグルの表示 class を決める
 */
import { match } from 'ts-pattern';

/**
 * デスクトップ nav の class から、モバイル開閉ボタンに付ける表示 class を返す
 *
 * `hidden` かつ `sm|md|lg:flex` のとき、そのブレーク未満でトグルを出す。
 * 常時表示ナビなど該当しなければ null（トグル不要）。
 *
 * @param navClassName 部品 HTML 由来の nav className
 */
export function mobileNavToggleClassName(navClassName: string): string | null {
  if (!/(?:^|\s)hidden(?:\s|$)/.test(navClassName)) {
    return null;
  }

  if (/(?:^|\s)md:flex(?:\s|$)/.test(navClassName)) {
    return 'md:hidden';
  }

  if (/(?:^|\s)sm:flex(?:\s|$)/.test(navClassName)) {
    return 'sm:hidden';
  }

  if (/(?:^|\s)lg:flex(?:\s|$)/.test(navClassName)) {
    return 'lg:hidden';
  }

  return null;
}

/**
 * SP トグルをヘッダ中央に孤立させないラッパ class
 *
 * 狭幅は flex-1 + justify-end で右寄せ。デスクトップは contents で親 flex に nav を戻す。
 *
 * @param toggleClassName mobileNavToggleClassName の戻り（非 null）
 */
export function mobileNavShellClassName(toggleClassName: string): string {
  return match(toggleClassName)
    .with('md:hidden', () => 'flex flex-1 items-center justify-end md:contents')
    .with('sm:hidden', () => 'flex flex-1 items-center justify-end sm:contents')
    .with('lg:hidden', () => 'flex flex-1 items-center justify-end lg:contents')
    .otherwise(() => 'flex flex-1 items-center justify-end');
}
