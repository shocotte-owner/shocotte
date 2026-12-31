/** GET /api/admin/media/upload-policy 応答 */
export type MediaUploadPolicyWire = {
  allowedMimes: string[];
  maxKbByMime: Record<string, number>;
};

const MIME_ACCEPT_EXTENSION: Record<string, string> = {
  'application/pdf': '.pdf',
};

/** file input の accept 文字列を組み立てる */
export function mediaAcceptFromPolicy(allowedMimes: string[]): string {
  return allowedMimes
    .map((mime) => MIME_ACCEPT_EXTENSION[mime] ?? mime)
    .join(',');
}
