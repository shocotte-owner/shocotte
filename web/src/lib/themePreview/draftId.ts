/** プレビュー下書き ID（UUID v4） */
const PREVIEW_DRAFT_ID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * プレビュー下書き ID として受理するか
 *
 * @param value クエリやファイル名
 */
export function isPreviewDraftId(value: string): boolean {
  return PREVIEW_DRAFT_ID_PATTERN.test(value);
}
