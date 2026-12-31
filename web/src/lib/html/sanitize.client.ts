import {
  HTML_PURIFY_CONFIG,
  normalizeEscapedHtmlSource,
  postProcessSanitizedHtml,
} from './sanitize.shared';

/**
 * リッチテキスト HTML をサニタイズして返す（Client Component 用）
 */
export async function sanitizeHtml(
  html: string | null | undefined,
): Promise<string> {
  if (!html) {
    return '';
  }

  const { default: DOMPurify } = await import('dompurify');
  const purified = DOMPurify.sanitize(
    normalizeEscapedHtmlSource(html),
    HTML_PURIFY_CONFIG,
  );

  return postProcessSanitizedHtml(purified);
}
