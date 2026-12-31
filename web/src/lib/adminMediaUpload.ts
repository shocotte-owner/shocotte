import { ApiClientError } from '@/lib/apiClientError';
import { ensureCsrf } from '@/lib/browserClient/http';
import { fieldErrorsFromLaravel } from '@/lib/validationErrors';

/** XSRF トークンを Cookie から読む */
function readXsrfToken(): string {
  const match = document.cookie.match(/(?:^|;\s*)XSRF-TOKEN=([^;]*)/);
  return match ? decodeURIComponent(match[1]) : '';
}

/** メディア upload API の単体応答 */
export type MediaUploadWire = {
  id: number;
  path: string;
  originalName: string;
  mimeType: string | null;
  size: number;
};

/** 重複検知時の 409 応答 */
export type MediaDuplicateConflict = {
  duplicateOf: MediaUploadWire;
  matchType: 'name' | 'hash';
  message: string;
};

/** メディア重複の 409 例外 */
export class MediaDuplicateConflictError extends Error {
  /** duplicateOf / matchType を保持 */
  constructor(public readonly conflict: MediaDuplicateConflict) {
    super(conflict.message);
    this.name = 'MediaDuplicateConflictError';
  }
}

/** upload オプション */
export type MediaUploadOptions = {
  duplicateAction?: 'overwrite' | 'saveAsNew';
  overwriteMediaId?: number;
};

/** FormData に重複解決パラメータを付与 */
function appendUploadOptions(
  body: FormData,
  options: MediaUploadOptions,
): void {
  if (options.duplicateAction) {
    body.append('duplicateAction', options.duplicateAction);
  }
  if (options.overwriteMediaId !== undefined) {
    body.append('overwriteMediaId', String(options.overwriteMediaId));
  }
}

/** upload 応答を解釈する */
function parseUploadResponse(
  res: Response,
  json: Record<string, unknown>,
): MediaUploadWire {
  if (res.status === 409 && json.duplicateOf && json.matchType) {
    throw new MediaDuplicateConflictError({
      duplicateOf: json.duplicateOf as MediaUploadWire,
      matchType: json.matchType as 'name' | 'hash',
      message:
        typeof json.message === 'string'
          ? json.message
          : 'Duplicate media detected.',
    });
  }

  if (!res.ok) {
    const fieldErrors = fieldErrorsFromLaravel(
      json.errors as Record<string, string[]> | undefined,
    );
    const firstField = Object.values(fieldErrors)[0];
    const message =
      firstField ??
      (typeof json.message === 'string'
        ? json.message
        : `Upload failed (${res.status})`);
    throw new ApiClientError(res.status, message, fieldErrors);
  }

  return json as MediaUploadWire;
}

/**
 * メディア 1 件を upload する（重複時は MediaDuplicateConflictError）
 */
export async function uploadMediaFile(
  file: File,
  options: MediaUploadOptions = {},
): Promise<MediaUploadWire> {
  await ensureCsrf();

  const body = new FormData();
  body.append('file', file);
  appendUploadOptions(body, options);

  const res = await fetch('/api/admin/media', {
    method: 'POST',
    credentials: 'include',
    headers: {
      accept: 'application/json',
      'X-XSRF-TOKEN': readXsrfToken(),
    },
    body,
  });

  const text = await res.text();
  const json = text ? (JSON.parse(text) as Record<string, unknown>) : {};

  return parseUploadResponse(res, json);
}
