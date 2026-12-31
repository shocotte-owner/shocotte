/**
 * コンテンツ MCP 1 リクエスト分の OAuth access を保持する
 */
import { AsyncLocalStorage } from 'node:async_hooks';

/** リクエスト単位の Tool→Core 認証と監査用識別子（token はログに出さない） */
export type ContentMcpRequestAuth = {
  /** 入口で検証済みの Bearer access token */
  accessToken: string;
  /** Core 検証応答の scope 識別子一覧 */
  scopes: string[];
  userId: string;
  clientId: string;
  grantId: string | null;
  resource: string;
};

const storage = new AsyncLocalStorage<ContentMcpRequestAuth>();

/**
 * 受信 OAuth access を Tool 実行範囲へ載せる
 *
 * @param auth 入口で検証済みの access
 * @param run 実行する処理
 */
export function runWithContentMcpAuth<T>(
  auth: ContentMcpRequestAuth,
  run: () => T,
): T {
  return storage.run(
    {
      accessToken: auth.accessToken,
      scopes: [...auth.scopes],
      userId: auth.userId,
      clientId: auth.clientId,
      grantId: auth.grantId,
      resource: auth.resource,
    },
    run,
  );
}

/**
 * 現在のリクエストに載っている access token を返す
 */
export function contentMcpAccessTokenFromContext(): string | null {
  const token = storage.getStore()?.accessToken?.trim() ?? '';
  return token === '' ? null : token;
}

/**
 * 現在のリクエストに載っている scope 一覧を返す
 *
 * @returns scope 識別子
 */
export function contentMcpScopesFromContext(): string[] {
  const scopes = storage.getStore()?.scopes;
  if (!Array.isArray(scopes)) {
    return [];
  }

  return scopes.filter(
    (scope): scope is string => typeof scope === 'string' && scope !== '',
  );
}

/**
 * 現在のリクエストが指定 scope を持つか
 *
 * @param scope 必要 scope
 */
export function contentMcpHasScope(scope: string): boolean {
  return contentMcpScopesFromContext().includes(scope);
}

/**
 * 監査・rate 用の識別子（token 無し）
 */
export function contentMcpIdentityFromContext(): {
  userId: string;
  clientId: string;
  grantId: string | null;
  resource: string;
  scopes: string[];
} | null {
  const store = storage.getStore();
  if (store === undefined) {
    return null;
  }

  return {
    userId: store.userId,
    clientId: store.clientId,
    grantId: store.grantId,
    resource: store.resource,
    scopes: contentMcpScopesFromContext(),
  };
}
