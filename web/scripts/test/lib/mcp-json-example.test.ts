import {
  buildClaudeCodeMcpCommandExample,
  buildCodexMcpCommandExample,
  buildCursorMcpJsonExample,
  buildVsCodeMcpJsonExample,
  MCP_CLAUDE_CODE_CLIENT_ID,
  MCP_CODEX_CLIENT_ID,
  MCP_OAUTH_CALLBACK_PORT,
  MCP_PUBLIC_CLIENT_ID,
  MCP_VS_CODE_CLIENT_ID,
  mcpServerNames,
} from '@/components/admin/mcp-settings/mcpSettingKeys';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

describe('MCP connection examples', () => {
  /** 接続名: ホスト名から作り、サイトごとに衝突しない */
  it('derives server names from the site host', () => {
    assert.deepEqual(mcpServerNames('https://www.example.org'), {
      theme: 'www-example-org-theme',
      content: 'www-example-org-content',
    });
    assert.deepEqual(mcpServerNames('http://localhost:3000'), {
      theme: 'localhost-theme',
      content: 'localhost-content',
    });
    assert.deepEqual(mcpServerNames('not a url'), {
      theme: 'shocotte-theme',
      content: 'shocotte-content',
    });
  });

  /** Cursor: origin と CLIENT_ID */
  it('builds Cursor mcp.json with origin and client id', () => {
    const parsed = JSON.parse(
      buildCursorMcpJsonExample('https://cms.example.com/'),
    ) as {
      mcpServers: {
        'cms-example-com-content': { url: string; auth: { CLIENT_ID: string } };
      };
    };

    assert.equal(
      parsed.mcpServers['cms-example-com-content'].url,
      'https://cms.example.com/mcp/content',
    );
    assert.equal(
      parsed.mcpServers['cms-example-com-content'].auth.CLIENT_ID,
      MCP_PUBLIC_CLIENT_ID,
    );
  });

  /** Claude Code: CLI の add / login */
  it('builds Claude Code CLI add and login commands', () => {
    const commands = buildClaudeCodeMcpCommandExample(
      'https://cms.example.com/',
    );

    assert.equal(
      commands,
      [
        `claude mcp add --transport http --client-id ${MCP_CLAUDE_CODE_CLIENT_ID} --callback-port ${MCP_OAUTH_CALLBACK_PORT} cms-example-com-theme https://cms.example.com/mcp/theme`,
        `claude mcp add --transport http --client-id ${MCP_CLAUDE_CODE_CLIENT_ID} --callback-port ${MCP_OAUTH_CALLBACK_PORT} cms-example-com-content https://cms.example.com/mcp/content`,
        'claude mcp login cms-example-com-theme',
        'claude mcp login cms-example-com-content',
      ].join('\n'),
    );
  });

  /** Codex: CLI の add / login */
  it('builds Codex CLI add and login commands', () => {
    const commands = buildCodexMcpCommandExample('https://cms.example.com/');

    assert.equal(
      commands,
      [
        `codex mcp add cms-example-com-theme --url https://cms.example.com/mcp/theme --oauth-client-id ${MCP_CODEX_CLIENT_ID}`,
        `codex mcp add cms-example-com-content --url https://cms.example.com/mcp/content --oauth-client-id ${MCP_CODEX_CLIENT_ID}`,
        'codex mcp login cms-example-com-theme',
        'codex mcp login cms-example-com-content',
      ].join('\n'),
    );
  });

  /** VS Code: servers キーと oauth.clientId */
  it('builds VS Code mcp.json under servers with oauth', () => {
    const parsed = JSON.parse(
      buildVsCodeMcpJsonExample('https://cms.example.com'),
    ) as {
      servers: {
        'cms-example-com-theme': {
          type: string;
          url: string;
          oauth: { clientId: string };
        };
      };
    };

    assert.equal(parsed.servers['cms-example-com-theme'].type, 'http');
    assert.equal(
      parsed.servers['cms-example-com-theme'].url,
      'https://cms.example.com/mcp/theme',
    );
    assert.equal(
      parsed.servers['cms-example-com-theme'].oauth.clientId,
      MCP_VS_CODE_CLIENT_ID,
    );
  });
});
