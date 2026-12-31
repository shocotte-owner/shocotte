/**
 * 変換済み部品 JSX の i18n lint
 */
import type { ThemePartId } from './catalog';
import { isFormPageConvertedJsx } from './convert-form-page-html';
import { isHomePageTreeConvertedJsx } from './convert-home-page-html';
import type { ConvertedThemeParts } from './emit-theme-page-sources';
import { lintProductUiKeywordsInJsx } from './lint-part-html-i18n';

/**
 * 変換済み JSX に製品共有文言が残っていないか検証する
 *
 * @param convertedParts 変換済み部品
 */
export function lintConvertedThemePartsProductUi(
  convertedParts: ConvertedThemeParts,
): string[] {
  const violations: string[] = [];

  lintHomePageProductUi(convertedParts, violations);
  lintFormPageProductUi(convertedParts, violations);
  lintStringPartProductUi(convertedParts, violations);

  return violations;
}

/**
 * page.home の製品共有文言 lint
 *
 * @param convertedParts 変換済み部品
 * @param violations 違反行の出力先
 */
function lintHomePageProductUi(
  convertedParts: ConvertedThemeParts,
  violations: string[],
): void {
  const converted = convertedParts['page.home'];
  if (converted === undefined) {
    return;
  }

  if (isHomePageTreeConvertedJsx(converted)) {
    violations.push(
      ...lintProductUiKeywordsInJsx(converted.jsx, 'page.home.jsx'),
    );
    return;
  }

  if (typeof converted === 'string') {
    violations.push(...lintProductUiKeywordsInJsx(converted, 'page.home.jsx'));
  }
}

/**
 * page.form の製品共有文言 lint
 *
 * @param convertedParts 変換済み部品
 * @param violations 違反行の出力先
 */
function lintFormPageProductUi(
  convertedParts: ConvertedThemeParts,
  violations: string[],
): void {
  const converted = convertedParts['page.form'];
  if (converted === undefined || !isFormPageConvertedJsx(converted)) {
    return;
  }

  violations.push(
    ...lintProductUiKeywordsInJsx(converted.shellJsx, 'page.form.shell'),
  );
  if (converted.formViewJsx !== null) {
    violations.push(
      ...lintProductUiKeywordsInJsx(
        converted.formViewJsx,
        'page.form.formView',
      ),
    );
  }
}

/**
 * 文字列 JSX 部品の製品共有文言 lint
 *
 * @param convertedParts 変換済み部品
 * @param violations 違反行の出力先
 */
function lintStringPartProductUi(
  convertedParts: ConvertedThemeParts,
  violations: string[],
): void {
  for (const partId of Object.keys(convertedParts) as ThemePartId[]) {
    if (partId === 'page.home' || partId === 'page.form') {
      continue;
    }

    const converted = convertedParts[partId];
    if (typeof converted === 'string') {
      violations.push(
        ...lintProductUiKeywordsInJsx(converted, `${partId}.jsx`),
      );
    }
  }
}
