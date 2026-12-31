/**
 * コンテンツ MCP の記事・固定ページ業務（OAuth scope 早期ゲート → Core Admin API）
 */
import { match } from 'ts-pattern';
import { contentMcpAdminFetch } from './coreClient';
import { assertContentMcpReadScope, gateContentMcpStatus } from './scopeGate';
import type {
  ArticleWriteInput,
  ContentListQueryInput,
  PageWriteInput,
} from './wireSchemas';

/** Tool 応答の JSON ペイロード */
export type ContentMcpToolPayload = {
  ok: boolean;
  error?: string;
  status?: number;
  data?: unknown;
};

/**
 * MCP Tool の text 応答を組む
 *
 * @param payload JSON 本体
 */
export function contentMcpToolResult(payload: ContentMcpToolPayload): {
  content: Array<{ type: 'text'; text: string }>;
  isError?: boolean;
} {
  return {
    content: [
      {
        type: 'text',
        text: JSON.stringify(payload, null, 2),
      },
    ],
    ...(payload.ok ? {} : { isError: true }),
  };
}

/**
 * status を scope でゲートし、通れば draft|published を返す
 *
 * @param status 候補（省略時 draft）
 */
export function resolveGatedContentStatus(
  status: string | undefined,
): { ok: true; status: 'draft' | 'published' } | { ok: false; error: string } {
  const gated = gateContentMcpStatus(status ?? 'draft');
  return match(gated)
    .with({ ok: true }, (g) => ({ ok: true as const, status: g.status }))
    .with({ ok: false, reason: 'missing_publish_scope' }, () => ({
      ok: false as const,
      error: 'missing_publish_scope',
    }))
    .with({ ok: false, reason: 'missing_write_scope' }, () => ({
      ok: false as const,
      error: 'missing_write_scope',
    }))
    .with({ ok: false, reason: 'invalid_status' }, () => ({
      ok: false as const,
      error: 'invalid_status',
    }))
    .exhaustive();
}

/**
 * 一覧クエリを Admin index 用の query string にする
 *
 * @param query 一覧入力
 */
export function buildAdminContentListQuery(
  query: ContentListQueryInput,
): string {
  const params = new URLSearchParams();
  if (query.q !== undefined && query.q !== '') {
    params.set('q', query.q);
  }
  if (query.status !== undefined) {
    params.set('status', query.status);
  }
  if (query.sort !== undefined && query.sort !== '') {
    params.set('sort', query.sort);
  }
  if (query.dir !== undefined) {
    params.set('dir', query.dir);
  }
  if (query.page !== undefined) {
    params.set('page', String(query.page));
  }
  if (query.perPage !== undefined) {
    params.set('perPage', String(query.perPage));
  }

  const encoded = params.toString();
  return encoded === '' ? '' : `?${encoded}`;
}

/**
 * Core 呼び出し結果を Tool ペイロードへ写す（エラー時は status のみ、本文は出さない）
 *
 * @param response Admin fetch 結果
 */
function mapAdminResponse(response: {
  status: number;
  body: unknown;
}): ContentMcpToolPayload {
  if (response.status >= 200 && response.status < 300) {
    return { ok: true, status: response.status, data: response.body };
  }

  if (response.status === 409) {
    return {
      ok: false,
      error: 'core_conflict',
      status: 409,
    };
  }

  return {
    ok: false,
    error: 'core_http_error',
    status: response.status,
  };
}

/**
 * Core 認証欠落・timeout などを Tool ペイロードへ写す（詳細メッセージは出さない）
 *
 * @param error 捕捉した例外
 */
function mapCaughtError(error: unknown): ContentMcpToolPayload {
  if (error instanceof Error) {
    return match(error.message)
      .with('missing_access_token', () => ({
        ok: false as const,
        error: 'missing_access_token',
      }))
      .with('core_timeout', () => ({
        ok: false as const,
        error: 'core_timeout',
      }))
      .otherwise(() => ({
        ok: false as const,
        error: 'core_request_failed',
      }));
  }

  return {
    ok: false,
    error: 'core_request_failed',
  };
}

/**
 * 記事を作成する（publish scope 無しの published は Core を呼ばず拒否）
 *
 * @param input 記事 Wire
 */
export async function createArticle(
  input: ArticleWriteInput,
): Promise<ContentMcpToolPayload> {
  const gated = resolveGatedContentStatus(input.status);
  if (!gated.ok) {
    return { ok: false, error: gated.error };
  }

  try {
    const response = await contentMcpAdminFetch('/admin/articles', {
      method: 'POST',
      body: JSON.stringify({ ...input, status: gated.status }),
    });
    return mapAdminResponse(response);
  } catch (error) {
    return mapCaughtError(error);
  }
}

/**
 * 記事を 1 件取得する
 *
 * @param id 記事 id
 */
export async function getArticle(id: number): Promise<ContentMcpToolPayload> {
  const read = assertContentMcpReadScope();
  if (!read.ok) {
    return { ok: false, error: read.error };
  }

  try {
    const response = await contentMcpAdminFetch(`/admin/articles/${id}`);
    return mapAdminResponse(response);
  } catch (error) {
    return mapCaughtError(error);
  }
}

/**
 * 記事を更新する（publish scope 無しの published 化は拒否）
 *
 * @param id 記事 id
 * @param input 記事 Wire
 */
export async function updateArticle(
  id: number,
  input: ArticleWriteInput,
): Promise<ContentMcpToolPayload> {
  const gated = resolveGatedContentStatus(input.status);
  if (!gated.ok) {
    return { ok: false, error: gated.error };
  }

  try {
    const response = await contentMcpAdminFetch(`/admin/articles/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ ...input, status: gated.status }),
    });
    return mapAdminResponse(response);
  } catch (error) {
    return mapCaughtError(error);
  }
}

/**
 * 記事一覧・検索（Admin index と同じクエリ）
 *
 * @param query 一覧入力
 */
export async function listArticles(
  query: ContentListQueryInput,
): Promise<ContentMcpToolPayload> {
  const read = assertContentMcpReadScope();
  if (!read.ok) {
    return { ok: false, error: read.error };
  }

  try {
    const response = await contentMcpAdminFetch(
      `/admin/articles${buildAdminContentListQuery(query)}`,
    );
    return mapAdminResponse(response);
  } catch (error) {
    return mapCaughtError(error);
  }
}

/**
 * 固定ページを作成する（publish scope 無しの published は拒否）
 *
 * @param input 固定ページ Wire
 */
export async function createPage(
  input: PageWriteInput,
): Promise<ContentMcpToolPayload> {
  const gated = resolveGatedContentStatus(input.status);
  if (!gated.ok) {
    return { ok: false, error: gated.error };
  }

  try {
    const response = await contentMcpAdminFetch('/admin/pages', {
      method: 'POST',
      body: JSON.stringify({ ...input, status: gated.status }),
    });
    return mapAdminResponse(response);
  } catch (error) {
    return mapCaughtError(error);
  }
}

/**
 * 固定ページを 1 件取得する
 *
 * @param id 固定ページ id
 */
export async function getPage(id: number): Promise<ContentMcpToolPayload> {
  const read = assertContentMcpReadScope();
  if (!read.ok) {
    return { ok: false, error: read.error };
  }

  try {
    const response = await contentMcpAdminFetch(`/admin/pages/${id}`);
    return mapAdminResponse(response);
  } catch (error) {
    return mapCaughtError(error);
  }
}

/**
 * 固定ページを更新する（publish scope 無しの published 化は拒否）
 *
 * @param id 固定ページ id
 * @param input 固定ページ Wire
 */
export async function updatePage(
  id: number,
  input: PageWriteInput,
): Promise<ContentMcpToolPayload> {
  const gated = resolveGatedContentStatus(input.status);
  if (!gated.ok) {
    return { ok: false, error: gated.error };
  }

  try {
    const response = await contentMcpAdminFetch(`/admin/pages/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ ...input, status: gated.status }),
    });
    return mapAdminResponse(response);
  } catch (error) {
    return mapCaughtError(error);
  }
}

/**
 * 固定ページ一覧・検索（Admin index と同じクエリ）
 *
 * @param query 一覧入力
 */
export async function listPages(
  query: ContentListQueryInput,
): Promise<ContentMcpToolPayload> {
  const read = assertContentMcpReadScope();
  if (!read.ok) {
    return { ok: false, error: read.error };
  }

  try {
    const response = await contentMcpAdminFetch(
      `/admin/pages${buildAdminContentListQuery(query)}`,
    );
    return mapAdminResponse(response);
  } catch (error) {
    return mapCaughtError(error);
  }
}
