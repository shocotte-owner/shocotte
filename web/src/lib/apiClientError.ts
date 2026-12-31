/** browserClient が throw する API エラー（422 フィールドエラー付き） */
export class ApiClientError extends Error {
  /** HTTP ステータスとフィールドエラーを保持 */
  constructor(
    public readonly status: number,
    message: string,
    public readonly fieldErrors: Record<string, string> = {},
  ) {
    super(message);
    this.name = 'ApiClientError';
  }
}
