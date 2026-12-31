/**
 * FormPage.tsx ソース生成
 */
import {
  formPageExportNameFromSlug,
  formViewExportNameFromSlug,
} from './catalog';
import {
  isFormPageConvertedJsx,
  type FormPageConvertedJsx,
} from './convert-form-page-html';
import { buildThemePageI18nPreamble } from './emit-theme-i18n-preamble';
import { publicHrefImportLine } from './emit-theme-js-imports';

/**
 * JSX 本文をインデントする
 *
 * @param body JSX 本文
 * @param spaces 先頭スペース数
 */
function indentJsxBody(body: string, spaces: number): string {
  const prefix = ' '.repeat(spaces);
  return body
    .split('\n')
    .map((line) => (line.length > 0 ? `${prefix}${line}` : line))
    .join('\n');
}

/**
 * FormPage.tsx ソースを生成する
 *
 * @param slug テーマ slug
 * @param converted 変換済み JSX または分割結果
 */
export function buildFormPageSource(
  slug: string,
  converted: string | FormPageConvertedJsx,
): string {
  const exportName = formPageExportNameFromSlug(slug);
  const shellJsx =
    typeof converted === 'string' ? converted : converted.shellJsx;
  const usesThemedFormView =
    isFormPageConvertedJsx(converted) && converted.formViewJsx !== null;
  const themedFormImport = usesThemedFormView
    ? `import { ${formViewExportNameFromSlug(slug)} } from './FormView';\n`
    : '';
  const publicFormImport = shellJsx.includes('<PublicFormView')
    ? `import { PublicFormView } from '@/themes/_shared/form/PublicFormView';\n`
    : '';
  const i18n = buildThemePageI18nPreamble(shellJsx, slug);

  return `${publicFormImport}${themedFormImport}${publicHrefImportLine(shellJsx)}${i18n.imports}import { sanitizeHtml } from '@/lib/html';
import type { FormPageProps } from '@/themes/_shared/contracts';

/** ${slug} テーマのフォームページ */
export async function ${exportName}({ form }: FormPageProps) {
${i18n.setup}  const bodyHtml = form.body ? await sanitizeHtml(form.body) : '';

  return (
${indentJsxBody(shellJsx, 4)}
  );
}
`;
}
