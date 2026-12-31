/** MCP が meta に記載するテーマ説明の入力例（短い主題のみ） */
export const THEME_DESCRIPTION_PLACEHOLDER = '（短い主題）のテーマ';

/** テーマ説明・範囲フラグの MCP・brief 共通指示 */
export const THEME_DESCRIPTION_BRIEF_LINES = [
  '## テーマ説明（meta への記載必須）',
  '',
  '`theme.import.meta.json` では次を必ず書いてください。空欄やサンプルの未置換で出力しないでください。',
  '',
  '- **`description`（文字列）:** テーマの主題を短く（例: `企業向けのテーマ`）。長文のデザイン説明・ページ名の列挙は禁止',
  '- **`coversMember`（boolean）:** テーマが `page.member-*` 部品を出すなら `true`、出さない（製品既定のみ）なら `false`',
  '- **`coversEc`（boolean）:** テーマが `page.ec-*` 部品を出すなら `true`、出さないなら `false`',
  '',
  '管理画面では `description` を説明文、`coversMember` / `coversEc` が true のときだけ次のリストを出します。',
  '',
  '```',
  '企業向けのテーマ',
  '・ Myページあり',
  '・ ECページあり',
  '```',
  '',
  '例（基本・部品なし）: `"description": "読み物向けのテーマ", "coversMember": false, "coversEc": false`（リストは出ない）',
  '',
  '会員・EC 用の別の説明文キーは追加しません。範囲は boolean、主題は `description` です。',
  '',
] as const;

/** 管理テーマ選択用 TOP キャプチャの MCP・brief 共通指示（任意） */
export const THEME_PREVIEW_TOP_BRIEF_LINES = [
  '## TOP キャプチャ（任意・管理テーマ選択用）',
  '',
  'テーマパッケージ（取込入力）の直下に次のいずれかを置くと、管理画面のテーマ選択カードに TOP の縮小表示が出ます（優先順）。',
  '',
  '- `preview-top.webp`',
  '- `preview-top.png`',
  '- `preview-top.jpg`',
  '',
  '管理画面のフォルダ選択でも上記ファイル名を受理します。取込後は `web/src/themes/{slug}/` 直下に同じファイル名で残ります。CMS のメディア管理には載せません。無い場合は表示名の頭 1 文字のままです。',
  '',
] as const;

/** 取込テーマの追加 CSS（任意）。tokens.css の末尾へ足す */
export const THEME_TOKENS_APPEND_BRIEF_LINES = [
  '## 追加 CSS（任意・tokens.css の末尾）',
  '',
  'Tailwind クラスで書けない規則（表組みなど）だけ、テーマパッケージ直下の `tokens.append.css` に書く。部品 HTML の `<style>` は禁止のまま。',
  '',
  '- セレクタは `.theme-default` から書く。取込が `.theme-{識別子}` へ置換し、生成した `tokens.css` の末尾へ足す',
  '- `@import` は書かない',
  '- 管理画面のフォルダ選択はこのファイル名を受理する。出力テーマには `tokens.append.css` 自体は残さない',
  '- ファイルが無いテーマはこれまでどおり default の tokens だけ',
  '',
] as const;

/** TOP キャプチャと追加 CSS（brief / MCP で同じ順） */
export const THEME_OPTIONAL_PACKAGE_BRIEF_LINES = [
  ...THEME_PREVIEW_TOP_BRIEF_LINES,
  ...THEME_TOKENS_APPEND_BRIEF_LINES,
];
