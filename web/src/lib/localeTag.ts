/** locale タグの短い正規化（空白除去・`_` → `-`） */
export function normalizeLocaleTag(locale: string): string {
  return locale.trim().replaceAll('_', '-');
}
