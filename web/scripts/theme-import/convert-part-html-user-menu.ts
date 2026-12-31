/**
 * user-menu プレースホルダからゲスト導線の有無を読む
 */
import type { HtmlElement, HtmlTextNode } from './convert-part-html-elements';

/**
 * プレースホルダに会員登録導線があるか
 *
 * テーマデザインにあれば true。無ければ製品は出さない。
 *
 * @param element user-menu スロット要素
 */
export function userMenuPlaceholderShowsRegister(
  element: HtmlElement,
): boolean {
  const chunks: string[] = [];
  collectPlaceholderSignals(element, chunks);
  const blob = chunks.join('\n');

  if (/\/member\/register\b/i.test(blob)) {
    return true;
  }

  if (/会員登録|新規登録/.test(blob)) {
    return true;
  }

  if (/\bSign[\s-]*up\b/i.test(blob)) {
    return true;
  }

  return /\bRegister\b/i.test(blob);
}

/**
 * SiteUserMenu JSX に guestShowRegister を載せる
 *
 * @param expression カタログの SiteUserMenu 式
 * @param showRegister プレースホルダに会員登録があるか
 */
export function withUserMenuGuestShowRegister(
  expression: string,
  showRegister: boolean,
): string {
  if (/\bguestShowRegister\s*=/.test(expression)) {
    return expression.replace(
      /\bguestShowRegister\s*=\s*\{[^}]*}/,
      `guestShowRegister={${showRegister}}`,
    );
  }

  return expression.replace(
    /\s*\/>\s*$/,
    ` guestShowRegister={${showRegister}} />`,
  );
}

/**
 * プレースホルダの文言・href を集める
 *
 * @param node ノード
 * @param chunks 出力
 */
function collectPlaceholderSignals(
  node: HtmlElement | HtmlTextNode,
  chunks: string[],
): void {
  if (node.nodeName === '#text') {
    chunks.push((node as HtmlTextNode).value);
    return;
  }

  if (!('childNodes' in node) || !('attrs' in node)) {
    return;
  }

  for (const attr of node.attrs) {
    if (attr.name === 'href' || attr.name === 'data-shocotte-bind-href') {
      chunks.push(attr.value);
    }
  }

  for (const child of node.childNodes) {
    if (child.nodeName === '#comment') {
      continue;
    }

    collectPlaceholderSignals(child as HtmlElement, chunks);
  }
}
