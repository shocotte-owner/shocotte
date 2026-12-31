/**
 * 部品 HTML のマークアップスタイル違反（機械可読コード）
 */
import { themeImportViolation } from './violation-codes';

/**
 * インライン style / style 要素 / script / 危険 URI・ハンドラの違反を検出する
 *
 * @param content 検査対象 HTML
 * @param fileName 部品ファイル名
 */
export function collectThemeImportMarkupViolations(
  content: string,
  fileName: string,
): string[] {
  const violations: string[] = [];

  if (/\bstyle=\{\{/.test(content)) {
    violations.push(
      themeImportViolation('markup.inline_style_jsx', { fileName }),
    );
  }

  if (/\bstyle="/.test(content) || /\bstyle='/.test(content)) {
    violations.push(
      themeImportViolation('markup.inline_style_attr', { fileName }),
    );
  }

  if (/<style[\s>]/i.test(content)) {
    violations.push(themeImportViolation('markup.style_element', { fileName }));
  }

  if (/<script[\s>]/i.test(content)) {
    violations.push(
      themeImportViolation('markup.script_element', { fileName }),
    );
  }

  if (/\bjavascript\s*:/i.test(content)) {
    violations.push(
      themeImportViolation('markup.javascript_uri', { fileName }),
    );
  }

  if (/\son[a-z]+\s*=/i.test(content)) {
    violations.push(
      themeImportViolation('markup.inline_event_handler', { fileName }),
    );
  }

  return violations;
}
