/**
 * AI 依頼用テーマブリーフ生成
 */
import { buildThemeBriefListMapAndPaginationLines } from './brief-list-map-pagination';
import { MEMBER_ACCOUNT_DESIGN_BRIEF_LINES } from './brief-member-account';
import { buildPartSampleHtml } from './brief-samples';
import { assertValidThemeImportSlug } from './brief-slug';
import {
  THEME_DESCRIPTION_BRIEF_LINES,
  THEME_OPTIONAL_PACKAGE_BRIEF_LINES,
} from './brief-theme-description';
import {
  substituteThemeSlugInText,
  THEME_IMPORT_GLOBAL_CONSTRAINTS,
  THEME_PART_CATALOG,
  type ThemePartId,
} from './catalog';
import { listThemeBindCatalogEntries } from './catalog-bind-catalog';
import { EC_VIEW_CHROME_I18N_CONSTRAINT } from './catalog-ec-parts';
import { buildThemeI18nKeyCatalog } from './catalog-i18n-key';
import {
  POST_IMPORT_CONVERT_STRIP_BRIEF,
  POST_IMPORT_VISUAL_CONTRACT_BRIEF,
} from './catalog-post-import-visual-contract';
import {
  serializeThemeCatalog,
  serializeThemeCatalogForSlug,
} from './catalog-serialize';
import {
  IMPORTED_NAV_SHELL_CSS_URI,
  IMPORTED_NAV_SHELL_PREVIEW_INSTRUCTIONS,
} from './imported-nav-shell-preview';
import {
  buildThemeImportManifestJson,
  buildThemeImportManifestSample,
  THEME_IMPORT_MANIFEST_FILE_NAME,
} from './manifest';
import { discoverThemeImportRequiredLocales } from './theme-import-locales';

import { BUILTIN_THEME_SLUGS } from '../theme-registry/builtin-slugs';
import {
  discoverRegisteredThemes,
  findRegisteredTheme,
  type RegisteredThemeEntry,
} from '../theme-registry/discover';

export { buildPartSampleHtml } from './brief-samples';
export { assertValidThemeImportSlug } from './brief-slug';
export { BUILTIN_THEME_SLUGS };

/** テーマスコープ用 CSS クラス名を slug から導出する */
export function themeScopeClassFromSlug(slug: string): string {
  return `theme-${slug}`;
}

/** ブリーフ JSON のトップレベル形状 */
export interface ThemeBriefJson {
  slug: string;
  purpose: string;
  outputDirectory: string;
  catalog: ReturnType<typeof serializeThemeCatalog>;
  sampleHtml: Record<ThemePartId, string>;
}

/**
 * MCP / AI 向け部品 HTML 生成の slug を検証する（登録済み識別子は不可）
 *
 * @param slug テーマ slug
 * @param registered 登録済み一覧（省略時は themes ディレクトリから解決）
 */
export function assertValidThemeGenerationSlug(
  slug: string,
  registered?: readonly RegisteredThemeEntry[],
): void {
  assertValidThemeImportSlug(slug);

  const themes = registered ?? discoverRegisteredThemes();
  const existing = findRegisteredTheme(slug, themes);
  if (existing) {
    const originLabel =
      existing.origin === 'builtin' ? '同梱テーマ' : '登録済みテーマ';

    throw new Error(
      `Theme slug "${slug}" is already registered (${originLabel}: "${existing.name}"). Choose a new slug that is not already registered. Overwriting existing themes is not supported.`,
    );
  }
}

/**
 * AI 依頼用ブリーフを JSON で返す
 *
 * @param slug テーマ slug
 */
export function buildThemeBriefJson(slug: string): ThemeBriefJson {
  assertValidThemeImportSlug(slug);

  const sampleHtml = Object.fromEntries(
    THEME_PART_CATALOG.map((part) => [
      part.id,
      buildPartSampleHtml(slug, part.id),
    ]),
  ) as Record<ThemePartId, string>;

  return {
    slug,
    purpose:
      'Shocotte 公開サイトテーマの部品 HTML を、製品契約（部品 ID・スロット・制約）に沿って作成する',
    outputDirectory: 'parts/',
    catalog: serializeThemeCatalogForSlug(slug),
    sampleHtml,
  };
}

/**
 * ブリーフ先頭のテーマスコープ節（AI 誤用防止）
 *
 * @param slug テーマ slug
 */
function buildThemeScopeBriefLines(slug: string): string[] {
  const themeScopeClass = themeScopeClassFromSlug(slug);

  return [
    '## テーマスコープ（最重要）',
    '',
    `- **管理画面の取り込み slug と同一:** \`${slug}\``,
    `- layout.shell.html のルート \`class\` に **必ず \`${themeScopeClass}\`** を含める（他の \`theme-*\` 名は不可）`,
    '- **禁止**: `theme-default` / `theme-journal` など同梱テーマ名、`theme-{{slug}}` プレースホルダの未置換',
    '- トークン用クラス（`bg-background` 等）を使っても、ルートのテーマスコープは上記 slug 専用クラスであること',
    '',
  ];
}

/**
 * 出力形式・メタファイル節を返す
 *
 * @param slug テーマ slug
 */
function buildOutputFormatBriefLines(slug: string): string[] {
  const lines: string[] = [];

  lines.push('## 出力形式');
  lines.push('');
  lines.push(
    '次のファイルを **1 つのディレクトリ**（例: `parts/`）に配置してください。',
  );
  lines.push('');
  lines.push('```');
  lines.push('parts/');
  lines.push(`  ${THEME_IMPORT_MANIFEST_FILE_NAME}`);
  for (const part of THEME_PART_CATALOG) {
    lines.push(`  ${part.inputFileName}`);
  }
  lines.push('```');
  lines.push('');
  lines.push(
    `**\`${THEME_IMPORT_MANIFEST_FILE_NAME}\` は必須**です。管理画面の取り込みで識別子・表示名を自動読み込みします。`,
  );
  lines.push('');
  lines.push(...THEME_DESCRIPTION_BRIEF_LINES);
  lines.push(...THEME_OPTIONAL_PACKAGE_BRIEF_LINES);
  lines.push('```json');
  lines.push(
    buildThemeImportManifestJson(
      buildThemeImportManifestSample(slug, '（表示名）'),
    ).trimEnd(),
  );
  lines.push('```');
  lines.push('');
  lines.push(
    '部品は **任意採用** です。作らない部品のファイルは省略して構いません。',
  );

  return lines;
}

/**
 * manifest 多言語節を返す
 */
function buildManifestI18nBriefLines(): string[] {
  const requiredLocales = discoverThemeImportRequiredLocales().join(', ');
  const i18nKey = buildThemeI18nKeyCatalog();

  return [
    '## theme.import.meta.json の多言語（strings / topSections）',
    '',
    `- **allowedLocales（製品同梱）:** ${requiredLocales}。載せる locale は任意。載せた locale はこの一覧内・非空のみ`,
    '- **`strings`:** 短いテーマ固有 UI クロームのみ（バッジ等）。一覧見出し・intro は CMS 親 Page。Hero 段落は載せない',
    `- **部品 HTML 結び（必須）:** \`${i18nKey.attr}\` の値は manifest strings のキーと一致（例: articleList.badge）`,
    '- **`topSections.html[].bodyHtml`:** 載せる場合は CMS `top_sections` の html 行と 1:1。載せない場合は部品 HTML から主言語（ja）のみ locale マップとして抽出される',
    "- **articles 枠 / 製品文言:** 見出し・リードは i18n-key + strings 必須（lint）。製品共有文言は HTML 直書き（`t('ui.*')`）。同一文言を strings に載せても取込は止めず警告",
    '',
  ];
}

/**
 * 部品カタログ節を返す
 *
 * @param slug テーマ slug
 */
function buildPartCatalogBriefLines(slug: string): string[] {
  const lines: string[] = [];

  lines.push('## 部品カタログ');
  lines.push('');

  for (const part of THEME_PART_CATALOG) {
    lines.push(`### ${part.id}`);
    lines.push('');
    lines.push('| 項目 | 値 |');
    lines.push('|------|-----|');
    lines.push(`| 入力ファイル | \`${part.inputFileName}\` |`);
    lines.push(
      `| 変換後の出力 | \`web/src/themes/${slug}/${part.outputPath}\` |`,
    );
    lines.push('');
    lines.push('**部品固有の制約:**');
    lines.push('');
    for (const constraint of part.htmlConstraints) {
      lines.push(`- ${substituteThemeSlugInText(constraint, slug)}`);
    }
    lines.push('');
    lines.push('**スロット（`data-shocotte-slot`）:**');
    lines.push('');
    lines.push('| スロット ID | 意味 | 入力必須 |');
    lines.push('|-------------|------|----------|');
    for (const slot of part.slots) {
      lines.push(
        `| \`${slot.id}\` | ${slot.description} | ${slot.requiredInInput ? 'はい（未指定は警告）' : 'いいえ'} |`,
      );
    }
    lines.push('');
    lines.push('**サンプル HTML 骨格:**');
    lines.push('');
    lines.push('```html');
    lines.push(buildPartSampleHtml(slug, part.id));
    lines.push('```');
    lines.push('');
  }

  return lines;
}

/**
 * ブリーフ用 bind キー一覧表の行を返す（変換器の bind 定義から生成）
 */
function buildThemeBriefBindTableLines(): string[] {
  const lines = [
    '| 属性 | キー | 必須になるとき | 用途 |',
    '|------|------|----------------|------|',
  ];

  for (const entry of listThemeBindCatalogEntries()) {
    const requiredWhen =
      entry.requiredWhen.length > 0 ? entry.requiredWhen.join(' / ') : '任意';
    lines.push(
      `| \`${entry.attr}\` | \`${entry.key}\` | ${requiredWhen} | ${entry.description} |`,
    );
  }

  return lines;
}

/**
 * 取込後見た目契約・変換そぎ落とし・プレビュー nav shell のブリーフ行
 */
function buildPostImportContractBriefLines(): string[] {
  const lines = [
    POST_IMPORT_VISUAL_CONTRACT_BRIEF,
    '',
    POST_IMPORT_CONVERT_STRIP_BRIEF,
    '',
    '**プレビュー nav shell CSS:**',
    '',
  ];

  for (const line of IMPORTED_NAV_SHELL_PREVIEW_INSTRUCTIONS) {
    lines.push(`- ${line}`);
  }

  lines.push('');
  lines.push(
    `\`${IMPORTED_NAV_SHELL_CSS_URI}\` の本文は公開サイトの importedNavShell.css と同一です。`,
  );

  return lines;
}

/**
 * AI 依頼用ブリーフを Markdown で返す
 *
 * @param slug テーマ slug
 */
export function buildThemeBriefMarkdown(slug: string): string {
  assertValidThemeImportSlug(slug);
  const lines: string[] = [];

  lines.push('# Shocotte テーマ部品 HTML — AI 依頼ブリーフ');
  lines.push('');
  lines.push(`**テーマ slug:** \`${slug}\``);
  lines.push('');
  lines.push(...buildThemeScopeBriefLines(slug));
  lines.push('## 目的');
  lines.push('');
  lines.push(
    'Windframe 等のデザイン下書きに加え、Shocotte が要求する **製品契約**（部品 ID・`data-shocotte-slot`・Tailwind 制約）に従った部品 HTML を作成してください。公開サイトと同じ Tailwind に合わせ、プレビュー専用の別エンジン向けには書かない。CMS の値以外は部品 HTML の色・余白・高さ・フォント・インライン SVG をそのまま再現します。',
  );
  lines.push('');
  lines.push(...MEMBER_ACCOUNT_DESIGN_BRIEF_LINES);
  lines.push('## 共通制約');
  lines.push('');
  for (const constraint of THEME_IMPORT_GLOBAL_CONSTRAINTS) {
    lines.push(`- ${substituteThemeSlugInText(constraint, slug)}`);
  }
  lines.push('');
  lines.push('## CMS データ差し込み（`data-shocotte-bind`）');
  lines.push('');
  lines.push(
    'デザイン HTML の **構造・Tailwind クラスはそのまま取り込み**、CMS から来る値だけ `data-shocotte-bind` / `data-shocotte-bind-href` / `data-shocotte-bind-src` で差し替えます。次の表が **変換器が受け付けるキーの全一覧** です（`requiredWhen` が空なら任意。書かなければ出さない）。',
  );
  lines.push('');
  lines.push(...buildThemeBriefBindTableLines());
  lines.push('');
  lines.push(...buildThemeBriefListMapAndPaginationLines());
  lines.push(
    '**TOP セクション（`page.home`）:** 任意で `data-shocotte-top-section="html|articles"` を 2 枠そろえる（1 つでも付けたら両方必須）。通常 HTML は `data-shocotte-slot="top-html-body"`。記事一覧は `articles` スロット（list-map）。運用者が書く塊は html 枠の内側。公開されるのは CMS の `bodyHtml`。html 枠直下の `<section>` は 1 要素 = 1 つの `type: html` 行（外側タグと class を残す）。ネスト `<section>` では行を増やさない。直下に `<section>` が無い塊は html 1 行。デザイン種名 Hero / Stats では切らない。相対 `href`（`a` / `area`）は取込時に CMS ルートへ直す。`src` は触らない。空の穴埋めとして同じ見た目を枠外に置かない（公開で二重になる）。枠があるときは両枠とラッパー以外の要素を置かない。ヘッダー・フッターは `layout.shell`。公開 CSS の材料は `cms-html-source.ts`（取込の部品 HTML）と `cms-live-top-source.ts`（反映時の今の管理 HTML。cms-html-source.ts は書き換えない）。`section.*` bind と `data-shocotte-top-section="hero"` は無い。枠が無い旧レイアウトは `site-title` / `site-description` / `articles` のまま取込める。',
  );
  lines.push('');
  lines.push(
    '**form-view:** `page.form` は `form-part-row` + `form.part.label` + `form-part-field` でフィールド行テンプレを書きます。入力枠の `h-10` 等は **単行入力にだけ** 適用し、textarea / checkbox / radio には使いません。`col-span` などの列指定は `form-part-field` の枠に残り、単行の見た目とは分かれます。送信後と項目が無いときも、`form-view` に書いた列指定は残ります。空の `<div data-shocotte-slot="form-view"></div>` のみのときは `PublicFormView` にフォールバックします。`page.member-login` 等の会員部品は任意（全 5 必須ではない）。スロットは空の `form-view` のみ。見出しとラッパー class は部品 HTML に残し、内側は既存の会員フォームが入る。会員部品の form-view ラッパーは **`<div>`**（`<form>` 禁止。二重ネストになる）。`form-part-row` や list-map で会員フォームを組み立てない。`page.member-account` の内側は製品の `MemberAccountPage` が入り、**EC モジュールが有効なときだけ**注文履歴・送付先などへのリンクエリアを製品が出します（部品 HTML に `/shop/orders` 等を焼かない。無効時は出さない）。`nav` は list-mapです。公開側が現在ページへ `aria-current="page"` を付けるので、カレント色は `aria-[current=page]:` で指示します（書かなければ色は変わりません）。`nav` / `nav_items` にログイン・会員登録・マイページなどセッションで出し分けが必要な会員導線は置かないでください（会員導線は `user-menu`）。`layout.shell` の `<header>` 内に `header-extras`（公開多言語の LanguageSwitcher と、ec 有効時はカートアイコンが言語の左隣・製品注入。空の `shrink-0` 枠。横並び間隔は製品 flex+gap。部品にカート／言語 UI を焼かない）を必ず置きます。`user-menu` は外枠 `shrink-0` と内側 1 段の class を保持して `SiteUserMenu` を配線します。内側プレースホルダは `whitespace-nowrap`。PC の会員登録はプレースホルダの有無に従い、SP はログインのみです（設定 OFF なら出さない）。任意で `data-shocotte-slot="breadcrumb"`（ヘッダ直下など。見た目 class のみ。階層は props `breadcrumbItems`。無し／手書きは製品 `_shared` 既定）。',
  );
  lines.push('');
  lines.push(
    '**EC（`page.ec-*`）:** 会員部品と同型の任意部品（全 7 必須ではない。無くても取込成功・公開は製品既定）。`page.ec-product-list` は `products`（list-map。`product.name` + `product.slug` href + **主画像サムネ** `product.primaryMediaUrl`・未設定は空枠・全体表示）と `pagination`。**キャンペーンバナーはデザイン考慮:** 出すか出さないかは部品 HTML で決める。出すときは空の `data-shocotte-slot="campaign-banner"`。枠の大きさ・余白・枠線は class。画像と文言は全体キャンペーンの設定で、期間内だけその枠へ出す。期間外、中身が空、スロットが無いときは枠を出さない。文面と画像 URL を部品 HTML に書かない。`page.ec-product-detail` は `product-title` / `product-price` / `add-to-cart`（任意で `product-body` / `product-media`）。**商品画像はデザイン考慮:** 0〜3 枚。全体表示。alt＝商品名。空は非表示。複数枚を枠へ全部並べるか、カルーセル（今の 1 枚を `<>` で送る）にするかは部品 HTML で決める。横並びは `img` を 1 つ（`data-shocotte-slot="product-media"`）。取込が `product.mediaUrls` を順に繰り返し、選んだ枚をその枠へ全部出す。並び・余白・はみ出しは親の class。`flex` のままはみ出しを切らないと、2 枚目以降が枠の外へ出る。カルーセルはその `img` に `data-shocotte-product-media="carousel"` を付ける。枠の大きさ・枠線・画像の収め方は class。今どの枚を出すかは製品。未指定は横並び。カート〜注文詳細は会員 `form-view` と同型: **余白・戻りリンク・見出し・リードは部品 HTML に作り込む**（製品既定ページの見た目を空スロット＋薄い枠だけで済ませない）。view スロット内側は製品コンポーネント（`hideChrome` でページ枠・見出しを出さない）。view ラッパーは **`<div>`**（`<form>` 禁止）。部品 HTML にカート API・在庫・決済・注文状態を書かない。`page.home` の html／articles に EC を混ぜない。',
  );
  lines.push('');
  lines.push(`**EC view の文言:** ${EC_VIEW_CHROME_I18N_CONSTRAINT}`);
  lines.push('');
  lines.push(...buildPostImportContractBriefLines());
  lines.push('');
  lines.push(
    '**フッター:** `footer` スロットはデザイン HTML を構造保持で取込みます。説明・著作権は `settings.siteFooterDescriptionHtml` / `settings.siteFooterCopyrightHtml` の bind（取込後の layout は表示前に `sanitizeHtml`）。リンク列は `data-shocotte-slot="footer-link-columns"` 内に列テンプレ（`footer-link-column`）とリンク 1 件テンプレを書き、管理の **リンク列**（`site_footer_link_columns`）を二重 map します（nav と同型）。リンク列にもログイン・会員登録・マイページなどセッションで出し分けが必要な会員導線は置かないでください（会員導線は header の `user-menu`）。',
  );
  lines.push('');
  lines.push(...buildOutputFormatBriefLines(slug));
  lines.push('');
  lines.push(...buildManifestI18nBriefLines());
  lines.push('');
  lines.push('## デザイントークン（`data-shocotte-token`）');
  lines.push('');
  lines.push(
    '色・フォントは部品 HTML 内のメタ要素で指定できます（任意）。`data-shocotte-token` と `data-shocotte-value` の両方が必須です。`font-sans` の先頭ファミリーが Google フォントなら、取込後の tokens.css と layout の stylesheet が読みます。太さは取込が font-data から付けます。layout に next/font は書きません。一覧に無い名前は読まず、取り込み結果の警告にします。',
  );
  lines.push('');
  lines.push('| トークン ID | CSS 変数 |');
  lines.push('|-------------|----------|');
  for (const token of serializeThemeCatalog().tokens) {
    lines.push(`| \`${token.id}\` | \`${token.cssVariable}\` |`);
  }
  lines.push('');
  lines.push('**例（layout.shell 内）:**');
  lines.push('');
  lines.push('```html');
  lines.push(`<div class="hidden" aria-hidden="true">
  <span data-shocotte-token="accent" data-shocotte-value="#a855f7"></span>
  <span data-shocotte-token="font-sans" data-shocotte-value="'Inter', system-ui, sans-serif"></span>
</div>`);
  lines.push('```');
  lines.push('');
  lines.push(
    '補助ヒューリスティック: ルート `.theme-{slug}` の `bg-[#hex]` から `background` を推定します（明示指定がある場合はそちらを優先）。',
  );
  lines.push('');
  lines.push(...buildPartCatalogBriefLines(slug));

  return lines.join('\n');
}
