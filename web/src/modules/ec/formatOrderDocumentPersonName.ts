/**
 * 通常帳票向けの氏名表示（管理 UI 言語が ja のときだけ敬称を付ける）
 */
export function formatOrderDocumentPersonName(
  name: string | null | undefined,
  locale: string,
): string | null {
  if (name === null || name === undefined) {
    return null;
  }

  const trimmed = name.trim();
  if (trimmed === '') {
    return null;
  }

  if (!locale.startsWith('ja')) {
    return trimmed;
  }

  if (trimmed.endsWith('様') || trimmed.endsWith('さま')) {
    return trimmed;
  }

  return `${trimmed}様`;
}
