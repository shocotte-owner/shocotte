/**
 * layout.shell 向けの HTML 構造制約
 */
import { POST_IMPORT_LAYOUT_SHELL_VISUAL_CONSTRAINTS } from './catalog-post-import-visual-contract';

/** layout.shell 向けの HTML 構造制約 */
export const LAYOUT_SHELL_HTML_CONSTRAINTS = [
  '<header> 要素が必須',
  '<main> 要素が必須',
  'ルート要素に theme-{{slug}} クラス（変換時に実 slug に置換）',
  'data-shocotte-slot="user-menu" は <header> 内に配置',
  'data-shocotte-slot="header-extras" は <header> 内に必須（公開多言語の LanguageSwitcher ＋ ec 時カートアイコン用。空の shrink-0 枠。中身と横並び間隔は製品が注入）',
  'user-menu と header-extras のスロット要素 class に shrink-0 を含める。user-menu 内側は whitespace-nowrap。PC の会員登録はプレースホルダ有無、SP はログインのみ',
  '任意: data-shocotte-slot="breadcrumb"（ヘッダ直下など。見た目 class は部品。items は props breadcrumbItems。無し／手書きは製品 _shared 既定）',
  'nav カレント: 公開側が現在ページのナビリンクへ aria-current="page" を付ける。色変更は aria-[current=page]: で指示する（書かなければ色は変わらない）',
  ...POST_IMPORT_LAYOUT_SHELL_VISUAL_CONSTRAINTS,
] as const;
