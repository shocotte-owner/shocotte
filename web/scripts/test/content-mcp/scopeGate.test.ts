import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { runWithContentMcpAuth } from '../../content-mcp/requestContext';
import {
  gateContentMcpStatus,
  McpContentScope,
} from '../../content-mcp/scopeGate';
import { contentMcpTestAuth } from './contentMcpTestAuth';

describe('content-mcp/scopeGate', () => {
  /** write があれば draft は通る */
  it('allows draft with write scope', () => {
    runWithContentMcpAuth(
      contentMcpTestAuth([McpContentScope.Write], 't'),
      () => {
        assert.deepEqual(gateContentMcpStatus('draft'), {
          ok: true,
          status: 'draft',
        });
      },
    );
  });

  /** write のみでは published を拒否する */
  it('rejects published without publish scope', () => {
    runWithContentMcpAuth(
      contentMcpTestAuth([McpContentScope.Write], 't'),
      () => {
        assert.deepEqual(gateContentMcpStatus('published'), {
          ok: false,
          reason: 'missing_publish_scope',
        });
      },
    );
  });

  /** publish があれば published も通る */
  it('allows published with publish scope', () => {
    runWithContentMcpAuth(
      contentMcpTestAuth([McpContentScope.Publish], 't'),
      () => {
        assert.deepEqual(gateContentMcpStatus('published'), {
          ok: true,
          status: 'published',
        });
      },
    );
  });

  /** write 無しの draft は拒否する */
  it('rejects draft without write scope', () => {
    runWithContentMcpAuth(
      contentMcpTestAuth([McpContentScope.Read], 't'),
      () => {
        assert.deepEqual(gateContentMcpStatus('draft'), {
          ok: false,
          reason: 'missing_write_scope',
        });
      },
    );
  });

  /** 不正 status は拒否 */
  it('rejects invalid status', () => {
    runWithContentMcpAuth(
      contentMcpTestAuth([McpContentScope.Publish], 't'),
      () => {
        assert.deepEqual(gateContentMcpStatus('archived'), {
          ok: false,
          reason: 'invalid_status',
        });
      },
    );
  });
});
