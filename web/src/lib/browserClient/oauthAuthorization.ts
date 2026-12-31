/**
 * OAuth 同意用 Core API クライアント
 */

import { apiGet, apiMutate } from './http';

/** 同意画面用 payload */
export type OAuthConsentPayload = {
  authorizationId: string;
  clientId: string;
  clientName: string;
  resource: string;
  resourceKind: 'theme' | 'content' | string;
  scopes: Array<{ id: string; description: string }>;
  publishRequested: boolean;
  userCanPublish: boolean;
};

/** 許可／拒否後の redirect */
export type OAuthAuthorizationDecisionPayload = {
  redirectUri: string;
};

/**
 * 認可クエリを検証し同意 payload を返す
 *
 * @param queryString authorize URL のクエリ（先頭 ? なし）
 */
export function previewOAuthAuthorization(
  queryString: string,
): Promise<OAuthConsentPayload> {
  const suffix = queryString === '' ? '' : `?${queryString}`;
  return apiGet<OAuthConsentPayload>(`/oauth/authorization${suffix}`);
}

/**
 * 同意を許可する
 *
 * @param authorizationId 一時識別子
 */
export function approveOAuthAuthorization(
  authorizationId: string,
): Promise<OAuthAuthorizationDecisionPayload> {
  return apiMutate<OAuthAuthorizationDecisionPayload>(
    'POST',
    '/oauth/authorization/approve',
    { authorizationId },
  ).then((payload) => {
    if (payload === null) {
      throw new Error('Empty authorization decision');
    }
    return payload;
  });
}

/**
 * 同意を拒否する
 *
 * @param authorizationId 一時識別子
 */
export function denyOAuthAuthorization(
  authorizationId: string,
): Promise<OAuthAuthorizationDecisionPayload> {
  return apiMutate<OAuthAuthorizationDecisionPayload>(
    'POST',
    '/oauth/authorization/deny',
    { authorizationId },
  ).then((payload) => {
    if (payload === null) {
      throw new Error('Empty authorization decision');
    }
    return payload;
  });
}
