import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import { resolveContentMcpCoreOrigin } from '../../content-mcp/coreClient';
import {
  buildAdminContentListQuery,
  createArticle,
  getArticle,
  resolveGatedContentStatus,
  updateArticle,
} from '../../content-mcp/handlers';
import { runWithContentMcpAuth } from '../../content-mcp/requestContext';
import { McpContentScope } from '../../content-mcp/scopeGate';
import { contentMcpTestAuth } from './contentMcpTestAuth';

const ORIGIN_KEY = 'CORE_ORIGIN';

const originalOrigin = process.env[ORIGIN_KEY];
const originalFetch = globalThis.fetch;

afterEach(() => {
  restoreEnv(ORIGIN_KEY, originalOrigin);
  globalThis.fetch = originalFetch;
});

/**
 * env を元に戻す
 *
 * @param key 変数名
 * @param value 元の値
 */
function restoreEnv(key: string, value: string | undefined): void {
  if (value === undefined) {
    delete process.env[key];
  } else {
    process.env[key] = value;
  }
}

describe('content-mcp/handlers status gate', () => {
  /** 未設定の status は draft として write があれば通る */
  it('defaults omitted status to draft when write scope is present', () => {
    runWithContentMcpAuth(
      contentMcpTestAuth([McpContentScope.Write], 't'),
      () => {
        assert.deepEqual(resolveGatedContentStatus(undefined), {
          ok: true,
          status: 'draft',
        });
      },
    );
  });

  /** publish scope 無しの published 作成は Core を呼ばず拒否する */
  it('rejects published create without calling core when publish scope is missing', async () => {
    let fetchCalled = false;
    globalThis.fetch = (async () => {
      fetchCalled = true;
      return new Response('{}', { status: 201 });
    }) as typeof fetch;

    const result = await runWithContentMcpAuth(
      contentMcpTestAuth([McpContentScope.Write], 'oauth-access-token'),
      () =>
        createArticle({
          title: 'Demo',
          slug: 'demo',
          status: 'published',
          visibility: 'public',
        }),
    );

    assert.equal(result.ok, false);
    assert.equal(result.error, 'missing_publish_scope');
    assert.equal(fetchCalled, false);
  });

  /** publish scope があるとき published 作成は受信 OAuth を Core に付ける */
  it('allows published create and forwards oauth access token to core', async () => {
    process.env[ORIGIN_KEY] = 'http://core.test';

    let calledUrl = '';
    let authHeader = '';
    globalThis.fetch = (async (input, init) => {
      calledUrl = String(input);
      const headers = new Headers(init?.headers);
      authHeader = headers.get('Authorization') ?? '';
      return new Response(JSON.stringify({ id: 1, slug: 'demo' }), {
        status: 201,
      });
    }) as typeof fetch;

    const result = await runWithContentMcpAuth(
      contentMcpTestAuth([McpContentScope.Publish], 'oauth-access-token'),
      () =>
        createArticle({
          title: 'Demo',
          slug: 'demo',
          status: 'published',
          visibility: 'public',
        }),
    );

    assert.equal(result.ok, true);
    assert.equal(result.status, 201);
    assert.equal(calledUrl, 'http://core.test/api/admin/articles');
    assert.equal(authHeader, 'Bearer oauth-access-token');
  });
});

describe('content-mcp/handlers auth and query', () => {
  /** リクエスト文脈に scope が無いと作成できない */
  it('rejects create when access token context is missing', async () => {
    let fetchCalled = false;
    globalThis.fetch = (async () => {
      fetchCalled = true;
      return new Response('{}', { status: 201 });
    }) as typeof fetch;

    const result = await createArticle({
      title: 'Demo',
      slug: 'demo',
      status: 'draft',
      visibility: 'public',
    });

    assert.equal(result.ok, false);
    assert.equal(result.error, 'missing_write_scope');
    assert.equal(fetchCalled, false);
  });

  /** read scope 無しでは取得できない */
  it('rejects get without read scope', async () => {
    let fetchCalled = false;
    globalThis.fetch = (async () => {
      fetchCalled = true;
      return new Response('{}', { status: 200 });
    }) as typeof fetch;

    const result = await runWithContentMcpAuth(
      contentMcpTestAuth([McpContentScope.Write], 't'),
      () => getArticle(1),
    );

    assert.equal(result.ok, false);
    assert.equal(result.error, 'missing_read_scope');
    assert.equal(fetchCalled, false);
  });

  /** 一覧クエリは Admin index と同じキーを付ける */
  it('builds admin list query string', () => {
    assert.equal(
      buildAdminContentListQuery({
        q: 'hello',
        status: 'draft',
        sort: 'updated_at',
        dir: 'desc',
        page: 2,
        perPage: 20,
      }),
      '?q=hello&status=draft&sort=updated_at&dir=desc&page=2&perPage=20',
    );
  });

  /** Core Origin は末尾スラッシュを落とす */
  it('normalizes core origin', () => {
    process.env[ORIGIN_KEY] = 'http://core.test/';
    assert.equal(resolveContentMcpCoreOrigin(), 'http://core.test');
  });
});

describe('content-mcp/handlers error sanitization', () => {
  /** Core 4xx は status のみ（本文は Tool 応答に載せない） */
  it('omits core error body from tool payload', async () => {
    process.env[ORIGIN_KEY] = 'http://core.test';
    globalThis.fetch = (async () =>
      new Response(
        JSON.stringify({
          message: 'secret validation detail',
          errors: { body: ['too large'] },
        }),
        { status: 422 },
      )) as typeof fetch;

    const result = await runWithContentMcpAuth(
      contentMcpTestAuth([McpContentScope.Write], 'oauth-access-token'),
      () =>
        createArticle({
          title: 'Demo',
          slug: 'demo',
          status: 'draft',
          visibility: 'public',
        }),
    );

    assert.equal(result.ok, false);
    assert.equal(result.error, 'core_http_error');
    assert.equal(result.status, 422);
    assert.equal(result.data, undefined);
    assert.equal(JSON.stringify(result).includes('secret'), false);
  });

  /** Core 409 は core_conflict（本文は載せない） */
  it('maps core 409 to core_conflict without body', async () => {
    process.env[ORIGIN_KEY] = 'http://core.test';
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ message: 'secret conflict detail' }), {
        status: 409,
      })) as typeof fetch;

    const result = await runWithContentMcpAuth(
      contentMcpTestAuth([McpContentScope.Write], 'oauth-access-token'),
      () =>
        updateArticle(1, {
          title: 'Demo',
          slug: 'demo',
          status: 'draft',
          visibility: 'public',
          updatedAt: '2026-09-21T00:00:00Z',
        }),
    );

    assert.equal(result.ok, false);
    assert.equal(result.error, 'core_conflict');
    assert.equal(result.status, 409);
    assert.equal(result.data, undefined);
    assert.equal(JSON.stringify(result).includes('secret'), false);
  });

  /** timeout は core_timeout（内部詳細は出さない） */
  it('maps abort to core_timeout without details', async () => {
    process.env[ORIGIN_KEY] = 'http://core.test';
    globalThis.fetch = (async () => {
      const err = new Error('The operation was aborted');
      err.name = 'AbortError';
      throw err;
    }) as typeof fetch;

    const result = await runWithContentMcpAuth(
      contentMcpTestAuth([McpContentScope.Write], 'oauth-access-token'),
      () =>
        createArticle({
          title: 'Demo',
          slug: 'demo',
          status: 'draft',
          visibility: 'public',
        }),
    );

    assert.equal(result.ok, false);
    assert.equal(result.error, 'core_timeout');
    assert.equal(result.data, undefined);
  });

  /** 予期しない例外の message は Tool 応答に載せない */
  it('sanitizes unexpected core request failures', async () => {
    process.env[ORIGIN_KEY] = 'http://core.test';
    globalThis.fetch = (async () => {
      throw new Error('Bearer oauth-access-token leaked stack');
    }) as typeof fetch;

    const result = await runWithContentMcpAuth(
      contentMcpTestAuth([McpContentScope.Write], 'oauth-access-token'),
      () =>
        createArticle({
          title: 'Demo',
          slug: 'demo',
          status: 'draft',
          visibility: 'public',
        }),
    );

    assert.equal(result.ok, false);
    assert.equal(result.error, 'core_request_failed');
    assert.equal(result.data, undefined);
    assert.equal(JSON.stringify(result).includes('oauth-access-token'), false);
    assert.equal(JSON.stringify(result).includes('leaked'), false);
  });
});
