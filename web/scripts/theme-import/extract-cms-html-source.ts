/**
 * 取込部品 HTML を CSS スキャン用ソースにする
 */

/** 取込テーマに残す CSS スキャン用ソース（描画しない） */
export const CMS_HTML_SOURCE_FILE_NAME = 'cms-html-source.ts';

/** 反映が書く今の管理 HTML で、cms-html-source.ts は書き換えない */
export const CMS_LIVE_TOP_SOURCE_FILE_NAME = 'cms-live-top-source.ts';

/**
 * テンプレートリテラル用に HTML をエスケープする
 *
 * @param html 連結した HTML
 */
function escapeTemplateLiteral(html: string): string {
  return html
    .replaceAll('\\', '\\\\')
    .replaceAll('`', '\\`')
    .replaceAll('${', '\\${');
}

/**
 * 部品 HTML を Tailwind が読める TS モジュールにする
 *
 * class 属性は JSON にせずそのまま残す
 *
 * @param html 連結した部品 HTML
 */
export function buildCmsHtmlSourceModule(html: string): string {
  return `/**
 * 運用 HTML の class を公開 CSS に載せる。描画しない
 */
export const cmsHtmlSource = \`${escapeTemplateLiteral(html)}\`;
`;
}

/**
 * 提供された部品 HTML を連結する
 *
 * @param htmls 部品ファイルの中身
 */
export function joinPartHtmlForCmsSource(htmls: string[]): string {
  return htmls.join('\n').trim();
}
