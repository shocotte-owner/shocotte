/**
 * layout.shell 部品 HTML の構造違反（機械可読コード）
 */
import { themeImportViolation } from './violation-codes';

/**
 * layout.shell の必須構造を検証する
 *
 * @param options slug・HTML・ファイル名
 */
export function lintLayoutShellViolations(options: {
  slug: string;
  html: string;
  fileName: string;
}): string[] {
  const violations: string[] = [];
  const stripped = options.html;

  if (!/<header[\s>]/.test(stripped)) {
    violations.push(
      themeImportViolation('layout.missing_header', {
        fileName: options.fileName,
      }),
    );
  }

  if (!/<main[\s>]/.test(stripped)) {
    violations.push(
      themeImportViolation('layout.missing_main', {
        fileName: options.fileName,
      }),
    );
  }

  const themeScopePattern = new RegExp(
    `theme[-_]${options.slug.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`,
  );
  const hasConcreteScope = themeScopePattern.test(stripped);
  const hasSlugPlaceholder = /theme-\{\{slug}}/.test(stripped);
  if (!hasConcreteScope && !hasSlugPlaceholder) {
    violations.push(
      themeImportViolation('layout.missing_scope', {
        fileName: options.fileName,
        slug: options.slug,
      }),
    );
  }

  return violations;
}
