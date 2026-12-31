/**
 * テーマ生成 readiness（識別子確認）
 */
import {
  assertValidThemeGenerationSlug,
  themeScopeClassFromSlug,
} from '../theme-import/brief';
import {
  buildThemeImportManifestJson,
  buildThemeImportManifestSample,
  THEME_IMPORT_MANIFEST_FILE_NAME,
} from '../theme-import/manifest';
import {
  discoverRegisteredThemes,
  findRegisteredTheme,
  type RegisteredThemeEntry,
} from '../theme-registry/discover';
import {
  buildInvalidSlugQuestionForHuman,
  buildRegisteredSlugConflictQuestion,
  buildThemeIdentifierQuestionForHuman,
  THEME_IDENTIFIER_HINT_FOR_ASSISTANT,
} from './themeGenerationPrompts';

/** check_theme_generation_readiness の戻り値 */
export type ThemeGenerationReadinessResult =
  | {
      status: 'needs_user_input';
      registeredThemes: RegisteredThemeEntry[];
      registeredSlugs: string[];
      missingFields: Array<'themeIdentifier' | 'themeDisplayName'>;
      questionForUser: string;
      hintForAssistant: string;
    }
  | {
      status: 'ready';
      registeredThemes: RegisteredThemeEntry[];
      registeredSlugs: string[];
      slug: string;
      themeScopeClass: string;
      manifestFileName: typeof THEME_IMPORT_MANIFEST_FILE_NAME;
      manifestExample: string;
      nextStep: string;
    };

/**
 * テーマ生成の前提（識別子）が揃っているか確認する
 *
 * @param slug テーマ識別子（未確定なら省略）
 */
export function checkThemeGenerationReadiness(
  slug?: string,
): ThemeGenerationReadinessResult {
  const registeredThemes = discoverRegisteredThemes();
  const registeredSlugs = registeredThemes.map((theme) => theme.slug);
  const trimmed = slug?.trim() ?? '';

  if (trimmed === '') {
    return {
      status: 'needs_user_input',
      registeredThemes,
      registeredSlugs,
      missingFields: ['themeIdentifier', 'themeDisplayName'],
      questionForUser: buildThemeIdentifierQuestionForHuman(registeredThemes),
      hintForAssistant: THEME_IDENTIFIER_HINT_FOR_ASSISTANT,
    };
  }

  const existing = findRegisteredTheme(trimmed, registeredThemes);
  if (existing) {
    return {
      status: 'needs_user_input',
      registeredThemes,
      registeredSlugs,
      missingFields: ['themeIdentifier'],
      questionForUser: buildRegisteredSlugConflictQuestion(
        trimmed,
        existing,
        registeredThemes,
      ),
      hintForAssistant: THEME_IDENTIFIER_HINT_FOR_ASSISTANT,
    };
  }

  try {
    assertValidThemeGenerationSlug(trimmed, registeredThemes);
  } catch {
    return {
      status: 'needs_user_input',
      registeredThemes,
      registeredSlugs,
      missingFields: ['themeIdentifier'],
      questionForUser: buildInvalidSlugQuestionForHuman(registeredThemes),
      hintForAssistant: THEME_IDENTIFIER_HINT_FOR_ASSISTANT,
    };
  }

  const themeScopeClass = themeScopeClassFromSlug(trimmed);

  return {
    status: 'ready',
    registeredThemes,
    registeredSlugs,
    slug: trimmed,
    themeScopeClass,
    manifestFileName: THEME_IMPORT_MANIFEST_FILE_NAME,
    manifestExample: buildThemeImportManifestJson(
      buildThemeImportManifestSample(trimmed, '（人間に確認した表示名）'),
    ).trimEnd(),
    nextStep: `Call fetch_theme_conversion_context with slug "${trimmed}", then generate part HTML and ${THEME_IMPORT_MANIFEST_FILE_NAME}. Keep Tailwind visual classes, tokens, user-menu inner chrome, nav aria-[current=page]: current color, and inline SVG in the home html section.`,
  };
}
