import { extractWWWAuthenticateParams } from '@modelcontextprotocol/sdk/client/auth.js';
import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import { assertMcpAccess } from '../../mcp-access/access';
import {
  mockCoreTokenValidation,
  restoreMcpAccessEnv,
  setMcpEnv,
  testPublicSiteOrigin,
} from './mcpAccessTestEnv';

afterEach(() => {
  restoreMcpAccessEnv();
});

describe('mcp-access OAuth discovery challenge', () => {
  for (const resourceKind of ['theme', 'content'] as const) {
    for (const withBearer of [false, true]) {
      /** 未提示と検証拒否の両方で SDK が resource ごとの metadata URL を取得できる */
      it(`${resourceKind}: SDK discovers metadata when bearer is ${withBearer ? 'rejected' : 'missing'}`, async () => {
        setMcpEnv({ allowedHosts: '127.0.0.1' });
        const response = await assertMcpAccess(
          new Request(`${testPublicSiteOrigin()}/mcp/${resourceKind}`, {
            headers: withBearer
              ? { authorization: 'Bearer rejected-test-token' }
              : {},
          }),
          {
            resourceKind,
            siteOrigin: 'https://cms.example:8443/',
            fetch: mockCoreTokenValidation(401),
          },
        );
        assert.ok(response instanceof Response);
        assert.equal(response.status, 401);
        const metadataUrl = `https://cms.example:8443/.well-known/oauth-protected-resource/mcp/${resourceKind}`;
        assert.equal(
          extractWWWAuthenticateParams(response).resourceMetadataUrl?.href,
          metadataUrl,
        );
        assert.equal(
          response.headers.get('www-authenticate'),
          `Bearer resource_metadata="${metadataUrl}"`,
        );
      });
    }
  }
});
