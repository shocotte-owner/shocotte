/**
 * 取込テーマの Google フォント（layout に next/font は書かない）
 */
import {
  type GoogleSansFont,
  firstCssFontFamily,
  isGenericFontFamily,
  resolveGoogleSansFont,
} from './resolve-google-sans-font';

/**
 * 先頭ファミリーが Google 一覧に無く、かつ名前付きのときの警告
 *
 * @param fontSans font-sans トークン値
 */
export function googleSansImportWarning(
  fontSans: string,
): { code: string; family: string } | null {
  const first = firstCssFontFamily(fontSans);
  if (first === null || isGenericFontFamily(first)) {
    return null;
  }

  if (resolveGoogleSansFont(fontSans) !== null) {
    return null;
  }

  return { code: 'font.not_in_google_fonts', family: first };
}

/**
 * Google Fonts CSS2 の URL。無ければ空文字
 *
 * @param fontSans font-sans トークン値
 */
export function googleFontsStylesheetHref(fontSans: string): string {
  const font = resolveGoogleSansFont(fontSans);
  if (font === null) {
    return '';
  }

  return googleFontsCss2Href(font);
}

/**
 * Google Fonts CSS2 の URL
 *
 * @param font 解決済みフォント
 */
function googleFontsCss2Href(font: GoogleSansFont): string {
  const family = font.family.replaceAll(' ', '+');
  if (font.weights === null) {
    return `https://fonts.googleapis.com/css2?family=${family}&display=swap`;
  }

  if (font.styles !== null) {
    const italicPairs = font.weights.map((weight) => `1,${weight}`).join(';');

    return `https://fonts.googleapis.com/css2?family=${family}:ital,wght@${italicPairs}&display=swap`;
  }

  return `https://fonts.googleapis.com/css2?family=${family}:wght@${font.weights.join(';')}&display=swap`;
}
