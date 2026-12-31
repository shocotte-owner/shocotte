/**
 * 取込後見た目契約（カタログ不足を防ぐ）
 *
 * 公開の見た目＝カタログが定義した取込後契約。
 * プレビュー（例: localhost:8081）＝MCP カタログどおりに作成したテーマの URL。
 * 足りない＝カタログどおりのプレビュー取込後、CMS データ差し替え以外で見た目が変わること。
 * 色・グリッド・カード枚数などデザインの味は狭めない。
 */

/**
 * ナビ／フッタメニューにセッション出し分けが要る会員導線を置かない（カタログ・brief・MCP 共用）
 */
export const MEMBER_AUTH_LINKS_NOT_IN_NAV_OR_FOOTER =
  'ナビ（nav / nav_items）とフッタリンク列に、ログイン・会員登録・マイページなどセッションで出し分けが必要な会員導線を置かない。会員導線は header の user-menu（SiteUserMenu）だけに任せる';

/**
 * header-extras スロット説明（カタログ slots・制約共用）
 *
 * 製品が LanguageSwitcher と（ec 時）カートアイコンを注入する。部品は空枠のみ
 */
export const HEADER_EXTRAS_SLOT_DESCRIPTION =
  '公開ヘッダー追補枠（CMS 基本＋モジュール）。header 内必須。空の shrink-0 枠。公開多言語 ON かつ locale 2 件以上で LanguageSwitcher（ISO コードの select のみ・言語名ラベルなし）。ec 有効時はカートアイコン（/shop/cart）を製品が言語切替の左隣に注入する。中身の横並び間隔は製品が flex+gap で付ける。部品 HTML にカート・言語切替を焼かない。幅はアイコン＋ select が並んでも潰れない前提で確保する';

/** header-extras 取込後見た目規則（1 行） */
export const HEADER_EXTRAS_POST_IMPORT_VISUAL =
  'header-extras: 空の shrink-0 枠を header 内必須。公開多言語で LanguageSwitcher、ec 有効時はカートアイコンが言語の左隣（製品 siteFrame）。横並び間隔は製品 flex+gap。部品にカート／言語 UI を焼かない。幅はアイコン＋ select 前提';

/** layout.shell 向け・取込後に必ず効く見た目規則（V1–V3） */
export const POST_IMPORT_LAYOUT_SHELL_VISUAL_CONSTRAINTS = [
  '取込後ヘッダ: ナビリンクがあるとき、サイト名・header-extras・user-menu など非 nav は縮まない。nav は余白を吸収し横スクロール・折り返しなし。プレビューにも公開と同じ nav shell CSS（MCP shocotte://theme/imported-nav-shell.css）を含める',
  '取込後ナビ: ImportedSiteNav が部品の nav class を保持。hidden かつ sm|md|lg:flex のとき製品が SP 用ハンバーガー＋ヘッダ下の縦メニューを出す（部品に別導線は不要）。link には shrink-0 と whitespace-nowrap が付く（部品にあれば重複しない）。件数は管理の nav_items。デスクトップは横並び・折り返しなし前提でテンプレを書く',
  HEADER_EXTRAS_POST_IMPORT_VISUAL,
  'user-menu: 外枠と内側 1 段の class を残る。操作 UI は SiteUserMenu（製品）。PC はプレースホルダに会員登録があれば出し無ければ出さない。SP はログインのみ（設定 OFF なら出さない）。会員 OFF 時は空になる',
  MEMBER_AUTH_LINKS_NOT_IN_NAV_OR_FOOTER,
] as const;

/**
 * 変換器のそぎ落とし契約
 *
 * プレビューに書いてあっても取込で消える／置き換わるもの。カタログ不足を防ぐ。
 */
export const POST_IMPORT_CONVERT_STRIP_CONSTRAINTS = [
  'data-shocotte-bind 付き要素の内側は CMS 値に置き換わる（子マークアップは残らない）。アイコンや追加要素は bind 要素の外に置く',
  'list-map / footer 列 / form 行: コンテナ直下のテンプレは先頭 1 件だけ残す。2 件目以降と空状態ノードは捨てる。プレビューに複数並べても公開は 1 テンプレの map',
  'html-body / top-html-body: 内側のプレースホルダ HTML は捨て、公開は CMS の bodyHtml（外枠 class は残る）',
  'HTML コメントは取込で破棄する（見た目用にコメントへ頼らない）',
  'data-shocotte-token の hidden メタ要素は色・フォント指定用で、公開描画には出さない（意図的）',
  'expansion component は現行カタログ未使用。もし使うと部品 HTML は捨てて固定式だけになる',
  'form-view: 取込後の公開ルートは常に <form>（部品が div / section でも form に付け替わる）。class は残る。プレビューも <form data-shocotte-slot="form-view"> で書く。form タグ向け CSS 以外に頼らない',
  'pagination（page.article-list / page.articles-hub）: 内側プレースホルダは捨て、製品 PublicPagination に置き換わる。外枠 class は残る。1 ページしか無いときは非表示。page.home の articles 枠には付けない',
] as const;

/** ブリーフ用の取込後見た目契約段落 */
export const POST_IMPORT_VISUAL_CONTRACT_BRIEF = [
  '**取込後見た目契約（カタログ）:** 公開の見た目はカタログが定義した取込後契約です。MCP カタログどおりに作ったプレビュー（例: localhost:8081）と取込後が、CMS のデータ差し替え以外でずれるならカタログ不足です。色・グリッド・カード枚数などデザインの味は狭めません。',
  'ヘッダは取込後、ナビがあるとき非 nav（サイト名・header-extras・user-menu 等）が縮まず nav が余白を吸収します（横スクロール・折り返しなし）。ナビは ImportedSiteNav が部品 class を保持し、`hidden`+`sm|md|lg:flex` のとき製品が SP 用ハンバーガーとヘッダ下の縦メニューを出します。ナビ link には shrink-0 と whitespace-nowrap が付きます。header-extras は公開多言語の LanguageSwitcher と、ec 有効時のカートアイコン（言語の左隣・製品注入。横並びは製品 flex+gap）用の空 `shrink-0` 枠です。部品にカートや言語 UI を焼かないでください。user-menu は SiteUserMenu（PC はプレースホルダ踏襲、SP はログインのみ）です。狭幅でのヘッダ全体の見え方は部品作成時に確認してください（lint 強制ではありません）。',
  `${MEMBER_AUTH_LINKS_NOT_IN_NAV_OR_FOOTER}。`,
].join(' ');

/** ブリーフ用・変換そぎ落とし契約段落 */
export const POST_IMPORT_CONVERT_STRIP_BRIEF =
  '**取込で消える／置き換わるもの（変換契約）:** `data-shocotte-bind` の内側は CMS 値のみ（アイコン等は bind の外）。list-map 系は直下テンプレ先頭 1 件だけ。html-body 内側プレースホルダは CMS 本文。HTML コメントは破棄。token 用 hidden は公開に出さない。`form-view` は取込後ルートが常に `<form>`（div / section でも付け替わる。class は残る）。プレビューも `<form>` で書く。`pagination`（一覧・ハブ必須）は内側を製品 PublicPagination に置き換える（外枠 class は残る。1 ページ時は非表示）。';

/** MCP 生成ガイド用の箇条書き（「- 」なし本文のみ） */
export const POST_IMPORT_VISUAL_CONTRACT_MCP_BULLETS = [
  '公開の見た目はカタログの取込後契約。MCP カタログどおりのプレビューと取込後が CMS データ以外でずれるならカタログ不足。色・グリッド・カード枚数の禁止はしない',
  'ヘッダ: 取込後は非 nav が縮まず nav が余白を吸収（横スクロール・折り返しなし）。同じ前提でプレビューのヘッダ flex を組む',
  HEADER_EXTRAS_POST_IMPORT_VISUAL,
  'ナビ: 取込後 ImportedSiteNav。hidden+sm|md|lg:flex なら製品が SP ハンバーガー＋ヘッダ下の縦メニューを出す。link に shrink-0 と whitespace-nowrap。横並び前提でテンプレを書く',
  'SP（注意・強制ではない）: 公開は狭幅を含むレスポンシブ必須。ヘッダ全体の狭幅での見え方（余白・並び）は部品作成時にプレビューで確認する。lint では落とさない',
  'user-menu: 外枠は shrink-0。PC はプレースホルダの会員登録有無に従う。SP はログインのみ。操作 UI は SiteUserMenu（製品）',
  MEMBER_AUTH_LINKS_NOT_IN_NAV_OR_FOOTER,
] as const;

/** MCP 生成ガイド用・変換そぎ落とし（「- 」なし） */
export const POST_IMPORT_CONVERT_STRIP_MCP_BULLETS = [
  'bind 要素の内側は CMS 値だけ。アイコン等は bind の外に置く',
  'list-map / footer 列 / form 行は直下テンプレ先頭 1 件だけ残る。2 件目以降は捨てる',
  'html-body 内側プレースホルダは捨てて CMS 本文。HTML コメントは破棄。token hidden は公開に出さない',
  'form-view は取込後ルートが常に <form>（div / section でも付け替わる。class は残る）。プレビューも <form data-shocotte-slot="form-view"> で書く',
  'page.article-list / page.articles-hub の pagination は必須。内側は製品 PublicPagination（外枠 class は残る。1 ページ時は非表示）。page.home の articles には付けない',
] as const;

/**
 * 契約文にデザイン味を狭める禁止が入っていないこと（テスト用キーワード）
 *
 * @returns 禁止すべき過剰制約の語（含まれてはならない）
 */
export function postImportContractForbiddenOverConstraintPhrases(): string[] {
  return [
    'カード枚数を固定',
    'グリッド列数を固定',
    '色の種類を制限',
    'デザイン種名で切ることを必須',
  ];
}
