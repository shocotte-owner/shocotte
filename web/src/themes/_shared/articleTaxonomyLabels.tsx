/**
 * 空でない代表カテゴリ・タグ名（未設定は出さない）
 *
 * @param categoryLabel 代表カテゴリ名
 * @param tagLabel 代表タグ名
 */
export function visibleArticleTaxonomyLabels(
  categoryLabel: string,
  tagLabel: string,
): string[] {
  return [categoryLabel, tagLabel].filter((label) => label !== '');
}

/** 代表カテゴリ・タグ（どちらも空なら描画しない） */
export function ArticleTaxonomyLabels({
  categoryLabel,
  tagLabel,
}: {
  categoryLabel: string;
  tagLabel: string;
}) {
  const labels = visibleArticleTaxonomyLabels(categoryLabel, tagLabel);
  if (labels.length === 0) {
    return null;
  }

  return (
    <p className='flex flex-wrap gap-x-2 gap-y-1 text-xs text-muted'>
      {labels.map((label, index) => (
        <span key={`${index}-${label}`}>{label}</span>
      ))}
    </p>
  );
}
