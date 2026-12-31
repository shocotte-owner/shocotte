/**
 * 部品カタログの JSON シリアライズ（ブリーフ・MCP 用）
 */
import {
  SHOCOTTE_TOKEN_CSS_VARS,
  THEME_IMPORT_GLOBAL_CONSTRAINTS,
  THEME_PART_CATALOG,
  THEME_SHOCOTTE_TOKEN_DEFAULTS,
  THEME_SHOCOTTE_TOKEN_IDS,
  substituteThemeSlugInText,
} from './catalog';
import { listThemeBindCatalogEntries } from './catalog-bind-catalog';
import { buildThemeI18nKeyCatalog } from './catalog-i18n-key';
import { discoverThemeImportRequiredLocales } from './theme-import-locales';

/**
 * 部品カタログを JSON シリアライズ可能な形で返す（ブリーフ・MCP 用。binds 含む）
 */
export function serializeThemeCatalog() {
  return buildSerializedThemeCatalog((constraint) => constraint);
}

/**
 * カタログ制約内の theme-{{slug}} を実 slug に置換した JSON を返す（MCP 変換コンテキスト用）
 *
 * @param slug テーマ slug
 */
export function serializeThemeCatalogForSlug(slug: string) {
  return buildSerializedThemeCatalog((constraint) =>
    substituteThemeSlugInText(constraint, slug),
  );
}

/**
 * 部品カタログ JSON の共通組み立て
 *
 * @param mapConstraint htmlConstraints 各行の変換
 */
function buildSerializedThemeCatalog(
  mapConstraint: (constraint: string) => string,
) {
  return {
    globalConstraints: [...THEME_IMPORT_GLOBAL_CONSTRAINTS],
    requiredLocales: discoverThemeImportRequiredLocales(),
    manifestI18n: {
      strings:
        'テーマ内キー → locale マップ。短い UI クロームのみ（バッジ・リード等）',
      topSections:
        'html[].bodyHtml は locale マップ。CMS top_sections の html 行と 1:1',
    },
    i18nKeys: buildThemeI18nKeyCatalog(),
    tokens: THEME_SHOCOTTE_TOKEN_IDS.map((id) => ({
      id,
      cssVariable: SHOCOTTE_TOKEN_CSS_VARS[id],
      defaultValue: THEME_SHOCOTTE_TOKEN_DEFAULTS[id],
    })),
    binds: listThemeBindCatalogEntries(),
    parts: THEME_PART_CATALOG.map((part) => ({
      id: part.id,
      inputFileName: part.inputFileName,
      outputPath: part.outputPath,
      exportNameSuffix: part.exportNameSuffix,
      htmlConstraints: part.htmlConstraints.map(mapConstraint),
      slots: part.slots.map((slot) => ({
        id: slot.id,
        description: slot.description,
        expansion: slot.expansion,
        jsxExpression: slot.jsxExpression,
        requiredInInput: slot.requiredInInput ?? false,
        omitWhenExpression: slot.omitWhenExpression ?? null,
        jsxAttributeExpressions: slot.jsxAttributeExpressions
          ? { ...slot.jsxAttributeExpressions }
          : null,
      })),
    })),
  };
}
