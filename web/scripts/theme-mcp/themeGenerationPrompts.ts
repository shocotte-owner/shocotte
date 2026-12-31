import type { RegisteredThemeEntry } from '../theme-registry/discover';

/**
 * 人間向けに登録済みテーマを短文列挙する
 *
 * @param themes 登録済み一覧
 */
export function formatRegisteredThemesForHuman(
  themes: readonly RegisteredThemeEntry[],
): string {
  if (themes.length === 0) {
    return '（登録済みテーマはありません）';
  }

  return themes.map((theme) => `${theme.slug}（${theme.name}）`).join('、');
}

/**
 * 人間に新規識別子を聞く文面（登録済み一覧＋上記以外を指定）
 *
 * @param themes 登録済み一覧
 */
export function buildThemeIdentifierQuestionForHuman(
  themes: readonly RegisteredThemeEntry[],
): string {
  const summary = formatRegisteredThemesForHuman(themes);

  return (
    `既に登録されている識別子: ${summary}。` +
    '上記以外の新しい識別子（英小文字・数字・ハイフン）と表示名を教えてください。'
  );
}

/**
 * 登録済み識別子と衝突したときの人間向け文面
 *
 * @param slug 衝突した識別子
 * @param existing 既存エントリ
 * @param themes 登録済み一覧
 */
export function buildRegisteredSlugConflictQuestion(
  slug: string,
  existing: RegisteredThemeEntry,
  themes: readonly RegisteredThemeEntry[],
): string {
  const summary = formatRegisteredThemesForHuman(themes);
  const originLabel =
    existing.origin === 'builtin' ? '同梱テーマ' : '登録済みテーマ';

  return (
    `「${slug}」は既に登録済みです（${originLabel}: ${existing.name}）。` +
    `登録済みの識別子: ${summary}。` +
    '上記に含まれない別の識別子と表示名を教えてください。上書きはできません。'
  );
}

/**
 * 識別子形式が不正なときの人間向け文面
 *
 * @param themes 登録済み一覧
 */
export function buildInvalidSlugQuestionForHuman(
  themes: readonly RegisteredThemeEntry[],
): string {
  const summary = formatRegisteredThemesForHuman(themes);

  return (
    '識別子は英小文字・数字・ハイフンのみで、先頭は英字にしてください。' +
    `既に登録されている識別子: ${summary}。` +
    '上記以外の識別子と表示名を教えてください。'
  );
}

/** AI 向け: 識別子確認時の共通ヒント */
export const THEME_IDENTIFIER_HINT_FOR_ASSISTANT =
  'registeredSlugs lists identifiers already taken. Do not invent slugs or reuse examples from docs. Ask the human for a slug NOT in registeredSlugs, then call this tool again with their exact words.';
