import {
  buildProtectedResourceMetadata,
  loadAuthorizationServerIssuer,
} from '@/lib/mcpOAuthMetadata';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

const ORIGINS = {
  siteOrigin: 'https://cms.example.com/',
  authorizationServer: 'https://oauth.example.com/',
};

describe('buildProtectedResourceMetadata', () => {
  /** テーマ metadata はテーマ resource と read scope だけを公開する */
  it('builds isolated theme metadata', () => {
    const metadata = buildProtectedResourceMetadata('theme', ORIGINS);

    assert.ok(metadata);
    assert.equal(metadata.resource, 'https://cms.example.com/mcp/theme');
    assert.deepEqual(metadata['authorization_servers'], [
      'https://oauth.example.com',
    ]);
    assert.deepEqual(metadata['scopes_supported'], ['mcp:theme:read']);
    assert.deepEqual(metadata['bearer_methods_supported'], ['header']);
    assert.equal(metadata['resource_name'], 'Shocotte Theme MCP');
    assert.doesNotMatch(JSON.stringify(metadata), /content|admin/);
  });

  /** コンテンツ metadata は read／write／publish 以外を公開しない */
  it('builds content metadata with the bounded scope set', () => {
    const metadata = buildProtectedResourceMetadata('content', ORIGINS);

    assert.ok(metadata);
    assert.equal(metadata.resource, 'https://cms.example.com/mcp/content');
    assert.deepEqual(metadata['scopes_supported'], [
      'mcp:content:read',
      'mcp:content:write',
      'mcp:content:publish',
    ]);
    assert.doesNotMatch(JSON.stringify(metadata), /theme:read|users|settings/);
  });

  /** 未定義 resource に metadata を返さない */
  it('rejects unknown resources', () => {
    assert.equal(buildProtectedResourceMetadata('products', ORIGINS), null);
  });

  /** 内部接続先ではなく Core metadata の公開 issuer を採用する */
  it('loads the public issuer from core metadata', async () => {
    const issuer = await loadAuthorizationServerIssuer(
      'http://core:8000',
      async () => Response.json({ issuer: 'https://oauth.example.com/' }),
    );

    assert.equal(issuer, 'https://oauth.example.com');
  });

  /** issuer が無い Core metadata を受け入れない */
  it('rejects core metadata without an issuer', async () => {
    await assert.rejects(
      loadAuthorizationServerIssuer('http://core:8000', async () =>
        Response.json(Object.fromEntries([['token_endpoint', '/oauth/token']])),
      ),
      /metadata is invalid/,
    );
  });
});
