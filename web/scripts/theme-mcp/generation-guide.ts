/**
 * テーマ部品生成前ガイド（MCP generation-guide）
 */
import { MEMBER_ACCOUNT_DESIGN_BRIEF_LINES } from '../theme-import/brief-member-account';
import {
  THEME_DESCRIPTION_BRIEF_LINES,
  THEME_OPTIONAL_PACKAGE_BRIEF_LINES,
} from '../theme-import/brief-theme-description';
import { EC_VIEW_CHROME_I18N_CONSTRAINT } from '../theme-import/catalog-ec-parts';
import {
  POST_IMPORT_CONVERT_STRIP_MCP_BULLETS,
  POST_IMPORT_VISUAL_CONTRACT_MCP_BULLETS,
} from '../theme-import/catalog-post-import-visual-contract';
import { IMPORTED_NAV_SHELL_PREVIEW_INSTRUCTIONS } from '../theme-import/imported-nav-shell-preview';
import { THEME_IMPORT_MANIFEST_FILE_NAME } from '../theme-import/manifest';
import { discoverThemeImportRequiredLocales } from '../theme-import/theme-import-locales';
import { discoverRegisteredThemes } from '../theme-registry/discover';
import {
  buildThemeIdentifierQuestionForHuman,
  formatRegisteredThemesForHuman,
} from './themeGenerationPrompts';

/**
 * AI が最初に読むべき生成前ガイド Markdown
 */
export function buildThemeGenerationGuideMarkdown(): string {
  const registered = discoverRegisteredThemes();
  const registeredSummary = formatRegisteredThemesForHuman(registered);
  const questionExample = buildThemeIdentifierQuestionForHuman(registered);
  const requiredLocales = discoverThemeImportRequiredLocales();
  const requiredLocalesLabel = requiredLocales.join(', ');

  return [
    '# Shocotte テーマ部品生成 — 開始前チェック',
    '',
    '## 登録済みテーマ（現在）',
    '',
    registeredSummary,
    '',
    '新規取り込みでは、人間に **上記一覧にない識別子** を教えてもらってください（上書き不可）。',
    '',
    '## 必ず人間に確認すること',
    '',
    'テーマ識別子が指示に**無い**場合、**推測・既存識別子の流用・文書中の例のコピーは禁止**です。',
    '`list_registered_themes` の結果を踏まえ、次の文で必ず質問してください:',
    '',
    `> ${questionExample}`,
    '',
    '## ツールの順序',
    '',
    '1. `list_registered_themes` または `check_theme_generation_readiness`（slug 未確定なら省略）',
    '2. 人間が識別子を答えたら、`check_theme_generation_readiness` を slug 付きで再実行',
    '3. `status: ready` になってから `fetch_theme_conversion_context` を呼ぶ',
    '4. 部品 HTML と **`theme.import.meta.json`** を同じ `parts/` に出力',
    '5. 各 HTML を `lint_theme_part_html` で検証（**list-map は `data-shocotte-bind` / `bind-href` 必須**。`layout.shell` の `footer` スロット使用時は公開フッター設定用 bind 必須。`footer-link-columns` 使用時は列・リンクテンプレと `footer.column.*` / `footer.link.*` bind 必須）',
    '',
    '## CMS データ差し込み',
    '',
    '- 記事公開日: 部品サンプルは**主言語の表示上書き**だけ。標準形は公開翻訳 `ui.dateFormats.published`。取込が `formatPublishedDate` + `publishedDatePatternsWithDefaults` に配線する。サンプルが日付に見えなければ上書きなし（翻訳のみ）',
    '- **全キー** は `shocotte://theme/catalog` および `fetch_theme_conversion_context` の `catalog.binds`（属性・必須条件・説明）。手書きの抜粋表は使わない',
    '- `requiredWhen` が空なら任意（書かなければ公開サイトに出さない）',
    '- lint で強制: list-map（`articles` / `hub-articles`）は `article.title` + `article.slug`（href。取込が `?from=` 付き詳細 URL にする）。`page.article-list` / `page.articles-hub` は `pagination` スロット必須（製品 PublicPagination。`page.home` の articles には付けない）。`footer` スロットは公開フッター HTML bind。`footer-link-columns` は列・リンクテンプレと `footer.column.title` / `footer.link.label` / `footer.link.href`。`form-part-row` は `form.part.label`',
    '- `page.article-detail` の一覧へ戻るは任意スロット `article-back`（見た目のみ。文言・href は props `backLabel` / `backHref`）。`articleDetail.backToList` の 3b は本線にしない',
    '- `layout.shell` のパンくずは任意スロット `breadcrumb`（見た目 class のみ。階層は props `breadcrumbItems`。`SiteBreadcrumb` が URL 追従）。無し／手書きは製品 `_shared` 既定',
    '- `page.article-list` / `page.articles-hub` のページ送りは必須スロット `pagination`（見た目 class のみ。中身は `PublicPagination`。1 ページしか無いときは非表示）',
    '',
    '## デザイン（取込後そのままで公開）',
    '',
    '- スタイルは Tailwind クラスのみ。余白・高さ・色は部品 HTML に書く。取込は CMS の値以外を落とさない',
    '- `lint_theme_part_html` は部品契約（slot / bind / 禁止タグ等）だけを見る。管理画面の TOP 本文保存は生成 CSS に載る class かを別途見る（`group` / `peer` マーカー単体は保存で拒否しない）',
    '- 公開サイトと同じ Tailwind に合わせる。プレビュー専用の別エンジン向けに書かない。色は `data-shocotte-token` と `bg-accent` 等',
    '- 色・フォントは `data-shocotte-token`。`font-sans` 先頭が Google フォントなら tokens.css と layout の stylesheet が読む。太さは取込が font-data から付ける。layout に next/font は書かない。一覧に無い名前は読まず取り込み結果の警告にする',
    ...POST_IMPORT_VISUAL_CONTRACT_MCP_BULLETS.map((line) => `- ${line}`),
    ...POST_IMPORT_CONVERT_STRIP_MCP_BULLETS.map((line) => `- ${line}`),
    ...IMPORTED_NAV_SHELL_PREVIEW_INSTRUCTIONS.map((line) => `- ${line}`),
    '- `nav` のカレント色は `aria-[current=page]:` で指示する。公開側が現在ページへ `aria-current="page"` を付ける。書かなければ色は変わらない',
    '- `page.home` の html 枠の中身にインライン SVG を書いてよい。`script`・`javascript:` URI・インラインイベントハンドラは禁止（lint で落とす）',
    '- `page.home` の html 枠直下の `<section>` は 1 要素 = 1 つの CMS html 行（外側タグと class を残す）。ネストでは行を増やさない。デザイン種名 Hero / Stats では切らない',
    '- 相対 `href`（`a` / `area`）は取込時に CMS ルートへ直す。`theme.import.meta.json` の `media` に列挙した画像等は取込材料とし、公開は CMS Media（`/storage/...`）。相対 `src` は取込 CLI では直さず、Core が Media URL へ直す。テーマ削除と CMS Media は連動しない',
    '- 会員ページ部品（`page.member-login` 等）は任意。全 5 必須ではない。スロットは空の `form-view` のみ。見出しとラッパー class は部品 HTML に書く（ラッパーは `<div>`。`<form>` 禁止）。内側にログイン API・セッション判定・パスワード検証を書かない。`form-part-row` は使わない',
    '- EC ページ部品（`page.ec-*`）は任意。全 7 必須ではない。無くても取込成功・公開は製品既定。一覧は `products` list-map（`product.name` + `product.slug` href）と `pagination`。キャンペーンバナーはデザイン考慮。商品一覧に空の `data-shocotte-slot="campaign-banner"` を置くと、期間内だけ画像と文言を出す。中身はキャンペーン設定。置かない・期間外・中身が空なら枠は出ない。文面と画像 URL は部品 HTML に書かない。詳細は `product-title` / `product-price` / `add-to-cart`。商品画像（`product-media`）はデザイン考慮。0〜3 枚・全体表示・alt＝商品名・空は非表示。複数枚を全部並べるかカルーセル（1 枚を `<>` で送る）かは部品 HTML で決める。横並びは `img` を 1 つ。取込が枚を枠へ全部出す。並びとはみ出しは親の class（`flex` ではみ出さない class を付ける）。カルーセルはその `img` に `data-shocotte-product-media="carousel"`。枠の見た目は class。枚の切り替えは製品。未指定は横並び。カート〜注文は会員 form-view と同型: **余白・戻りリンク・見出し・リードは部品 HTML に作り込む**（空スロット＋薄い枠だけで済ませない）。view スロット内側は製品コンポーネント（`hideChrome`）。ラッパーは `<div>`（`<form>` 禁止）。カート API・在庫・決済・注文状態を部品 HTML に書かない。`page.home` に EC を混ぜない',
    `- ${EC_VIEW_CHROME_I18N_CONSTRAINT}`,
    '',
    ...MEMBER_ACCOUNT_DESIGN_BRIEF_LINES,
    '## 必須出力ファイル',
    '',
    `- \`${THEME_IMPORT_MANIFEST_FILE_NAME}\` — slug・表示名を記載。取込材料の画像・フォントは任意の \`media\` 配列（例: \`"media": ["media/hero.png"]\`）。拡張子は png / jpg / jpeg / webp / gif / svg / ico / woff / woff2 / ttf / otf のみ。\`media/\` 直下のみ（\`media/○○/\` サブフォルダは不可）。SVG に script は不可。ファイルは parts と同じ階層の \`media/\` に置く。公開 URL 化は CMS Media 取込が担う`,
    '- `layout.shell.html` — ルート class に `theme-{識別子}` を含める',
    '',
    '## theme.import.meta.json',
    '',
    '識別子が未確定のうちは作らない。`check_theme_generation_readiness` が `status: ready` になったら、応答の `manifestExample` を基に、表示名・description のプレースホルダを実際の内容に書き換える。画像をテーマに同梱するときは `media` に相対パスを列挙し、同名ファイルを parts に含める。',
    '',
    ...THEME_DESCRIPTION_BRIEF_LINES,
    ...THEME_OPTIONAL_PACKAGE_BRIEF_LINES,
    '## 多言語（strings / topSections）',
    '',
    `- **allowedLocales（製品同梱）:** ${requiredLocalesLabel}。載せる locale は任意。載せた locale はこの一覧内・非空のみ`,
    '- **`strings`:** 短いテーマ固有 UI クロームのみ（バッジ・短いボタンラベル等）。一覧見出し・intro は CMS 親 Page。Hero 段落・WYSIWYG 塊は載せない',
    '- **部品 HTML 結び:** 短い装飾は `data-shocotte-i18n-key`（manifest `strings` と一致。例: articleList.badge）。一覧の見出し・intro は `page-title` / `page-intro` スロット（`articleList.title` / `lead` の i18n-key は拒否）。記事詳細の戻り文言は `article-back`（3b `articleDetail.backToList` は使わない）',
    '- **page.home articles 枠:** 見出し・リードなど list-map 外の文言は `data-shocotte-i18n-key` + `strings` 必須（無いと取込拒否）。「すべて見る」等の製品文言は meta に載せず HTML に主言語で書く',
    '- **`topSections.html[].bodyHtml`:** 載せる場合は CMS `top_sections` の html 行と 1:1。載せない場合は部品 HTML から主言語（ja）のみ locale マップとして抽出される',
    '- **製品共通文言との重複:** 記事一覧・送信・ログイン等と同一の文言を `strings` に載せても取込は止めない（警告）。部品では i18n-key を外すか表記を変える',
    '',
    '## 禁止',
    '',
    '- 登録済み識別子の再利用（新規取り込みは上記一覧以外のみ）',
    '- 文書やエラー文に出てきた例の識別子をそのまま使うこと',
    '- `theme-default` など既存テーマの class をそのままコピーすること',
    '- 識別子を聞かずに部品 HTML だけ生成すること',
    '- 部品の `media` を飛ばして、管理画面のメディアへだけ上げて代用すること（取込の `media` 配列を使う）',
    '',
  ].join('\n');
}
