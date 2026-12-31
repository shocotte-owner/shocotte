const PREVIEW_ACTIVATION_SELECTOR =
  'a[href], area[href], button, [role="link"], [role="button"], input[type="submit"], input[type="button"], input[type="reset"], input[type="image"], summary';

/**
 * closest を持つイベント対象（JSDOM とブラウザで Element の realm が違う）
 *
 * @param target イベント対象
 */
function eventTargetWithClosest(
  target: EventTarget | null,
): { closest: (selector: string) => unknown } | null {
  if (target === null || typeof target !== 'object') {
    return null;
  }

  if (!('closest' in target) || typeof target.closest !== 'function') {
    return null;
  }

  return target as { closest: (selector: string) => unknown };
}

/**
 * プレビュー上の起動イベントを無効化する
 *
 * @param event クリック・送信・キー
 */
export function blockPreviewInteraction(event: Event): void {
  event.preventDefault();
  event.stopPropagation();
}

/**
 * Enter / Space がリンクやボタンを起動するか
 *
 * @param event キーイベント
 */
export function shouldBlockPreviewKeydown(event: KeyboardEvent): boolean {
  if (event.key !== 'Enter' && event.key !== ' ') {
    return false;
  }

  const el = eventTargetWithClosest(event.target);

  return el !== null && el.closest(PREVIEW_ACTIVATION_SELECTOR) !== null;
}
