import { buildOAuthSessionEntryRedirect } from '@/lib/oauthAdminLoginRedirect';
import {
  issueOAuthSessionEntryTicket,
  OAUTH_SESSION_ENTRY_PATH_PREFIX,
  oauthSessionEntryHref,
  verifyOAuthSessionEntryTicket,
} from '@/lib/oauthSessionEntryTicket';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

const SECRET = 'unit-test-oauth-entry-secret';

describe('oauthSessionEntryTicket', () => {
  /** 発行と検証が同じ authorize パスを返す */
  it('round-trips authorize path', () => {
    const authorizePath =
      '/oauth/authorize?client_id=x&resource=http://127.0.0.1:3000/mcp/theme';
    const ticket = issueOAuthSessionEntryTicket(authorizePath, {
      secret: SECRET,
      nowMs: 1_700_000_000_000,
    });
    assert.ok(ticket !== null);
    const payload = verifyOAuthSessionEntryTicket(ticket, {
      secret: SECRET,
      nowMs: 1_700_000_000_000,
    });
    assert.ok(payload !== null);
    assert.equal(payload.authorizePath, authorizePath);
    assert.ok(payload.jti.length > 0);
  });

  /** 改ざん・期限切れ・admin パスは拒否 */
  it('rejects tamper expiry and non-authorize paths', () => {
    const ticket = issueOAuthSessionEntryTicket(
      '/oauth/authorize?resource=http://127.0.0.1:3000/mcp/theme',
      {
        secret: SECRET,
        nowMs: 1_700_000_000_000,
      },
    );
    assert.ok(ticket !== null);
    assert.equal(
      verifyOAuthSessionEntryTicket(`${ticket}x`, { secret: SECRET }),
      null,
    );
    assert.equal(
      verifyOAuthSessionEntryTicket(ticket, {
        secret: SECRET,
        nowMs: 1_700_000_000_000 + 601_000,
      }),
      null,
    );
    assert.equal(
      issueOAuthSessionEntryTicket('/secret-admin/login', { secret: SECRET }),
      null,
    );
  });

  /** 入口 URL は管理プレフィックスを含まない */
  it('entry href stays outside admin prefix', () => {
    const previous = process.env.SHOCOTTE_THEME_MCP_OAUTH_ENTRY_SECRET;
    process.env.SHOCOTTE_THEME_MCP_OAUTH_ENTRY_SECRET = SECRET;
    try {
      const href = buildOAuthSessionEntryRedirect(
        '/oauth/authorize?response_type=code&resource=http://127.0.0.1:3000/mcp/theme',
      );
      assert.ok(href.startsWith(`${OAUTH_SESSION_ENTRY_PATH_PREFIX}/`));
      assert.equal(href.includes('/admin/'), false);
      assert.equal(href.includes('secret-admin'), false);
      const ticket = href.slice(`${OAUTH_SESSION_ENTRY_PATH_PREFIX}/`.length);
      const decoded = decodeURIComponent(ticket);
      assert.equal(oauthSessionEntryHref(decoded), href);
      assert.ok(verifyOAuthSessionEntryTicket(decoded) !== null);
    } finally {
      restoreEnv('SHOCOTTE_THEME_MCP_OAUTH_ENTRY_SECRET', previous);
    }
  });

  /** テーマ用 ticket をコンテンツの resource に差し替えると検証できない */
  it('rejects a theme ticket rewritten as content', () => {
    const previousTheme = process.env.SHOCOTTE_THEME_MCP_OAUTH_ENTRY_SECRET;
    const previousContent = process.env.SHOCOTTE_CONTENT_MCP_OAUTH_ENTRY_SECRET;
    process.env.SHOCOTTE_THEME_MCP_OAUTH_ENTRY_SECRET = 'theme-entry-secret';
    process.env.SHOCOTTE_CONTENT_MCP_OAUTH_ENTRY_SECRET =
      'content-entry-secret';

    try {
      const themePath =
        '/oauth/authorize?client_id=x&resource=http://127.0.0.1:3000/mcp/theme';
      const ticket = issueOAuthSessionEntryTicket(themePath, {
        nowMs: 1_700_000_000_000,
      });
      assert.ok(ticket !== null);
      assert.equal(
        verifyOAuthSessionEntryTicket(ticket, { nowMs: 1_700_000_000_000 })
          ?.resourceKind,
        'theme',
      );

      const [body, sig] = ticket.split('.');
      assert.ok(body !== undefined && sig !== undefined);
      const payload = JSON.parse(
        Buffer.from(body, 'base64url').toString('utf8'),
      ) as { authorizePath: string; resourceKind: string };
      payload.authorizePath =
        '/oauth/authorize?client_id=x&resource=http://127.0.0.1:3000/mcp/content';
      payload.resourceKind = 'content';
      const rewritten = `${Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url')}.${sig}`;
      assert.equal(
        verifyOAuthSessionEntryTicket(rewritten, {
          nowMs: 1_700_000_000_000,
        }),
        null,
      );
    } finally {
      restoreEnv('SHOCOTTE_THEME_MCP_OAUTH_ENTRY_SECRET', previousTheme);
      restoreEnv('SHOCOTTE_CONTENT_MCP_OAUTH_ENTRY_SECRET', previousContent);
    }
  });
});

/**
 * テスト前の環境変数へ戻す
 *
 * @param key 変数名
 * @param value 元の値
 */
function restoreEnv(key: string, value: string | undefined): void {
  if (value === undefined) {
    delete process.env[key];
    return;
  }

  process.env[key] = value;
}
