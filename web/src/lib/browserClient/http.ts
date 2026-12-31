import {
  getAdminBasePathCache,
  resolveAdminLoginRedirectForUnauthorized,
} from '../adminPath';
import { ApiClientError } from '../apiClientError';
import { parseApiError } from '../parseApiError';

/**
 * Cookie 名の値を読む
 */
function readCookie(name: string): string | null {
  const match = document.cookie.match(new RegExp(`(^|;\\s*)${name}=([^;]*)`));
  return match ? decodeURIComponent(match[2]) : null;
}

/** Sanctum の CSRF トークン Cookie を取得する */
export async function ensureCsrf(force = false): Promise<void> {
  if (!force && readCookie('XSRF-TOKEN')) {
    return;
  }
  await fetch('/sanctum/csrf-cookie', { credentials: 'include' });
}

/**
 * 管理パネル上のセッション切れ（401）ならログインへ遷移する
 * （公開・会員画面では飛ばさない。419 CSRF とは混ぜない）
 */
function redirectAdminToLoginOnUnauthorized(status: number): void {
  if (status !== 401 || typeof window === 'undefined') {
    return;
  }
  const loginHref = resolveAdminLoginRedirectForUnauthorized(
    window.location.pathname,
    getAdminBasePathCache(),
  );
  if (loginHref === null) {
    return;
  }
  window.location.assign(loginHref);
}

/** 失敗した fetch 応答を ApiClientError に変換して throw する */
export async function throwApiError(res: Response): Promise<never> {
  const parsed = await parseApiError(res);
  if (parsed.status === 419) {
    await ensureCsrf(true);
  }
  redirectAdminToLoginOnUnauthorized(parsed.status);
  throw new ApiClientError(parsed.status, parsed.banner, parsed.fieldErrors);
}

/**
 * 成功応答の JSON を読む。HTML エラーページ等が混ざったら ApiClientError にする
 * （Unexpected token '<' を生で画面に出さない）
 */
async function readOkJson<T>(res: Response): Promise<T | null> {
  if (res.status === 204) {
    return null;
  }
  const text = await res.text();
  if (text.trim() === '') {
    return null;
  }
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new ApiClientError(
      res.status >= 400 ? res.status : 502,
      '処理に失敗しました。しばらくしてからもう一度お試しください。',
      {},
    );
  }
}

/** XSRF ヘッダ付き JSON 用ヘッダ */
export function csrfJsonHeaders(): Record<string, string> {
  return {
    accept: 'application/json',
    'content-type': 'application/json',
    'X-XSRF-TOKEN': readCookie('XSRF-TOKEN') ?? '',
  };
}

/** 認証付き GET リクエスト */
export async function apiGet<T>(path: string): Promise<T> {
  const res = await fetch(`/api${path}`, {
    credentials: 'include',
    headers: { accept: 'application/json' },
  });
  if (!res.ok) {
    await throwApiError(res);
  }
  return (await readOkJson<T>(res)) as T;
}

/** 認証付きファイルアップロード */
export async function uploadFile<T>(
  path: string,
  field: string,
  file: File,
): Promise<T | null> {
  await ensureCsrf();

  const body = new FormData();
  body.append(field, file);

  const res = await fetch(`/api${path}`, {
    method: 'POST',
    credentials: 'include',
    headers: {
      accept: 'application/json',
      'X-XSRF-TOKEN': readCookie('XSRF-TOKEN') ?? '',
    },
    body,
  });

  if (!res.ok) {
    await throwApiError(res);
  }

  return readOkJson<T>(res);
}

/**
 * 認証付き複数ファイルアップロード（FormData の `files[]`）
 */
export async function uploadFiles<T>(
  path: string,
  files: File[],
): Promise<T | null> {
  await ensureCsrf();

  const body = new FormData();
  for (const file of files) {
    body.append('files[]', file);
  }

  const res = await fetch(`/api${path}`, {
    method: 'POST',
    credentials: 'include',
    headers: {
      accept: 'application/json',
      'X-XSRF-TOKEN': readCookie('XSRF-TOKEN') ?? '',
    },
    body,
  });

  if (!res.ok) {
    await throwApiError(res);
  }

  return readOkJson<T>(res);
}

/**
 * 認証付き multipart POST（FormData）
 */
export async function postMultipartForm<T>(
  path: string,
  body: FormData,
): Promise<T | null> {
  await ensureCsrf();

  const res = await fetch(`/api${path}`, {
    method: 'POST',
    credentials: 'include',
    headers: {
      accept: 'application/json',
      'X-XSRF-TOKEN': readCookie('XSRF-TOKEN') ?? '',
    },
    body,
  });

  if (!res.ok) {
    await throwApiError(res);
  }

  return readOkJson<T>(res);
}

/** 認証付き POST/PUT/PATCH/DELETE */
export async function apiMutate<T>(
  method: 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  path: string,
  body?: unknown,
): Promise<T | null> {
  await ensureCsrf();

  const res = await fetch(`/api${path}`, {
    method,
    credentials: 'include',
    headers: csrfJsonHeaders(),
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  if (!res.ok) {
    await throwApiError(res);
  }

  return readOkJson<T>(res);
}
