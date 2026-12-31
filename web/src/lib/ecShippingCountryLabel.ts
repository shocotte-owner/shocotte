/** 表示中の言語の国名。無ければ ja、それも無ければ en */
export function countryOptionLabel(
  names: Record<string, string>,
  locale: string,
): string {
  const current = names[locale]?.trim();
  if (current) {
    return current;
  }
  const japanese = names.ja?.trim();
  if (japanese) {
    return japanese;
  }

  return names.en?.trim() ?? '';
}
