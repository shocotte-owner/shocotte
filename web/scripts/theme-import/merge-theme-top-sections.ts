/**
 * 部品 HTML 抽出と manifest topSections の bodyHtml をマージする
 */
import type {
  ThemeImportLocaleMap,
  ThemeImportTopSections,
} from '@/lib/themeImportManifest';
import type { ExtractedThemeTopSection } from './extract-theme-top-sections';
import { themeImportViolation } from './violation-codes';

/**
 * 抽出 html 行に manifest の locale マップを当てはめる
 *
 * @param extracted page.home から抽出したセクション列
 * @param topSections manifest topSections
 */
export function mergeThemeTopSectionsWithManifest(
  extracted: ExtractedThemeTopSection[],
  topSections: ThemeImportTopSections | undefined,
): { sections: ExtractedThemeTopSection[]; violations: string[] } {
  if (topSections?.html === undefined || topSections.html.length === 0) {
    return { sections: extracted, violations: [] };
  }

  const violations: string[] = [];
  const htmlRowIndexes: number[] = [];
  for (let index = 0; index < extracted.length; index += 1) {
    if (extracted[index]?.type === 'html') {
      htmlRowIndexes.push(index);
    }
  }

  if (htmlRowIndexes.length !== topSections.html.length) {
    violations.push(
      themeImportViolation('i18n.top_sections_html_count_mismatch', {
        extractedHtmlRows: String(htmlRowIndexes.length),
        manifestHtmlRows: String(topSections.html.length),
      }),
    );

    return { sections: extracted, violations };
  }

  const sections = extracted.map((section, index) => {
    if (section.type !== 'html') {
      return section;
    }

    const htmlIndex = htmlRowIndexes.indexOf(index);
    const manifestRow = topSections.html?.[htmlIndex];
    if (manifestRow === undefined) {
      return section;
    }

    return {
      ...section,
      bodyHtml: manifestRow.bodyHtml as ThemeImportLocaleMap,
    };
  });

  return { sections, violations };
}
