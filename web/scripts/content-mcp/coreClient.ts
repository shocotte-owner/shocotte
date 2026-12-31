/**
 * コンテンツ MCP Tool → Core Admin API
 *
 * 入口で検証した OAuth access token をそのまま Bearer にする
 * timeout 超過・本文秘匿は Tool 側で扱う
 */

import { CONTENT_MCP_CORE_TIMEOUT_MS } from '@/lib/contentHtmlLimits';
import { contentMcpAccessTokenFromContext } from './requestContext';

/** Core 認証が無い／不正なときの識別子 */
export type ContentMcpCoreAuthFailure = 'missing_access_token';

/** Core HTTP 呼び出し結果 */
export type ContentMcpAdminResponse = {
  status: number;
  body: unknown;
};

/**
 * Core API のオリジン（末尾スラッシュ無し）
 */
export function resolveContentMcpCoreOrigin(): string {
  const raw = process.env.CORE_ORIGIN ?? 'http://127.0.0.1:8000';
  return raw.replace(/\/$/, '');
}

/**
 * Admin API を受信 OAuth Bearer 付きで呼ぶ
 *
 * @param path `/admin/...`（先頭 `/api` は付けない）
 * @param init fetch オプション
 * @throws Error missing_access_token／core_timeout のとき message に識別子を入れる
 */
export async function contentMcpAdminFetch(
  path: string,
  init?: RequestInit,
): Promise<ContentMcpAdminResponse> {
  const token = contentMcpAccessTokenFromContext();
  if (token === null) {
    throw new Error('missing_access_token');
  }

  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${resolveContentMcpCoreOrigin()}/api${normalizedPath}`;
  const headers = buildAdminFetchHeaders(init, token);
  const { controller, clear } = armFetchTimeout(init?.signal ?? undefined);

  try {
    const response = await fetch(url, {
      ...init,
      headers,
      signal: controller.signal,
    });

    return {
      status: response.status,
      body: await parseAdminResponseBody(response),
    };
  } catch (error) {
    if (isAbortError(error)) {
      throw new Error('core_timeout');
    }

    throw error;
  } finally {
    clear();
  }
}

/**
 * Admin fetch 用ヘッダを組む
 *
 * @param init 呼び出し側オプション
 * @param token OAuth access token
 */
function buildAdminFetchHeaders(
  init: RequestInit | undefined,
  token: string,
): Headers {
  const headers = new Headers(init?.headers);
  headers.set('Accept', 'application/json');
  headers.set('Authorization', `Bearer ${token}`);
  if (init?.body !== undefined && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  return headers;
}

/**
 * timeout と upstream abort を AbortController に載せる
 *
 * @param upstreamSignal 呼び出し側 signal（省略可）
 */
function armFetchTimeout(upstreamSignal: AbortSignal | undefined): {
  controller: AbortController;
  clear: () => void;
} {
  const controller = new AbortController();
  const timeoutId = setTimeout(
    () => controller.abort(),
    CONTENT_MCP_CORE_TIMEOUT_MS,
  );

  /**
   * upstream の abort をコントローラへ伝える
   */
  function onUpstreamAbort(): void {
    controller.abort();
  }

  if (upstreamSignal !== undefined) {
    if (upstreamSignal.aborted) {
      controller.abort();
    } else {
      upstreamSignal.addEventListener('abort', onUpstreamAbort, { once: true });
    }
  }

  /**
   * timeout と listener を外す
   */
  function clear(): void {
    clearTimeout(timeoutId);
    if (upstreamSignal !== undefined) {
      upstreamSignal.removeEventListener('abort', onUpstreamAbort);
    }
  }

  return { controller, clear };
}

/**
 * 応答本文を JSON または null にする（非 JSON は捨てる）
 *
 * @param response fetch 応答
 */
async function parseAdminResponseBody(response: Response): Promise<unknown> {
  const text = await response.text();
  if (text === '') {
    return null;
  }

  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}

/**
 * Abort／timeout 由来の例外か
 *
 * @param error 捕捉した例外
 */
function isAbortError(error: unknown): boolean {
  if (error instanceof DOMException && error.name === 'AbortError') {
    return true;
  }

  return error instanceof Error && error.name === 'AbortError';
}
