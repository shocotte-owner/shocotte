import { ApiClientError } from '@/lib/apiClientError';
import { ensureCsrf } from '@/lib/browserClient/http';
import {
  readThemeImportManifestFromFiles,
  themeImportPartUploadFileName,
} from '@/lib/themeImportManifest';

/** POST /api/admin/settings/theme-import の応答 */
export interface ThemeImportResponse {
  success: boolean;
  exitCode: number;
  output: string;
  violations: string[];
  writtenPaths: string[];
  fallbackPages?: string[];
  warnings?: string[];
  reflectRequested?: boolean;
}

/** 取り込み API の失敗応答 */
export interface ThemeImportErrorPayload extends Partial<ThemeImportResponse> {
  message?: string;
  errors?: Record<string, string[]>;
}

/**
 * Cookie 名の値を読む
 */
function readCookie(name: string): string | null {
  const match = document.cookie.match(new RegExp(`(^|;\\s*)${name}=([^;]*)`));
  return match ? decodeURIComponent(match[2]) : null;
}

/**
 * 422 応答からフィールドエラーを取り出す
 */
export function fieldErrorsFromThemeImportPayload(
  payload: ThemeImportErrorPayload | null,
): Record<string, string> {
  if (!payload?.errors) {
    return {};
  }

  return Object.fromEntries(
    Object.entries(payload.errors).map(([key, messages]) => [
      key,
      messages[0] ?? '',
    ]),
  );
}

/**
 * 取り込み CLI 結果（422 でも violations / output を返す契約）
 */
export function isThemeImportResultPayload(
  payload: ThemeImportErrorPayload | null,
): payload is ThemeImportResponse {
  return (
    payload !== null &&
    typeof payload.success === 'boolean' &&
    typeof payload.exitCode === 'number' &&
    typeof payload.output === 'string' &&
    Array.isArray(payload.violations) &&
    (payload.fallbackPages === undefined ||
      Array.isArray(payload.fallbackPages)) &&
    (payload.warnings === undefined || Array.isArray(payload.warnings))
  );
}

/**
 * HTTP 応答を ThemeImportResponse に解釈する
 */
export function parseThemeImportResponse(
  res: Pick<Response, 'ok' | 'status'>,
  payload: ThemeImportErrorPayload | null,
): ThemeImportResponse {
  if (!payload) {
    throwThemeImportApiError(res as Response, payload);
  }

  if (isThemeImportResultPayload(payload)) {
    return {
      ...payload,
      fallbackPages: payload.fallbackPages ?? [],
      warnings: payload.warnings ?? [],
    };
  }

  if (!res.ok) {
    throwThemeImportApiError(res as Response, payload);
  }

  return payload as ThemeImportResponse;
}

/**
 * 失敗応答を ApiClientError に変換する
 */
function throwThemeImportApiError(
  res: Response,
  payload: ThemeImportErrorPayload | null,
): never {
  const fieldErrors = fieldErrorsFromThemeImportPayload(payload);
  const banner =
    Object.values(fieldErrors)[0] ??
    (typeof payload?.message === 'string' ? payload.message : null) ??
    '処理に失敗しました。';

  throw new ApiClientError(res.status, banner, fieldErrors);
}

/**
 * 部品 HTML 取り込み API を呼び出す
 */
export async function submitThemeImportRequest(options: {
  slug: string;
  name: string;
  files: File[];
}): Promise<ThemeImportResponse> {
  await ensureCsrf();

  const manifest = await readThemeImportManifestFromFiles(options.files);
  const mediaPaths = manifest?.media ?? [];

  const body = new FormData();
  body.append('slug', options.slug);
  if (options.name !== '') {
    body.append('name', options.name);
  }
  for (const file of options.files) {
    const uploadName = themeImportPartUploadFileName(file, mediaPaths);
    body.append('parts[]', file, uploadName);
    body.append('partsPaths[]', uploadName);
  }

  const res = await fetch('/api/admin/settings/theme-import', {
    method: 'POST',
    credentials: 'include',
    headers: {
      accept: 'application/json',
      'X-XSRF-TOKEN': readCookie('XSRF-TOKEN') ?? '',
    },
    body,
  });

  const payload = (await res
    .json()
    .catch(() => null)) as ThemeImportErrorPayload | null;

  return parseThemeImportResponse(res, payload);
}
