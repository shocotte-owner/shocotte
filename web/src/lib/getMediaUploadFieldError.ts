/** メディア upload の file / files 系バリデーションエラーを 1 件にまとめる */
export function getMediaUploadFieldError(
  fieldErrors: Record<string, string>,
): string | undefined {
  return (
    fieldErrors.file ||
    fieldErrors.files ||
    Object.entries(fieldErrors).find(([key]) => key.startsWith('files.'))?.[1]
  );
}
