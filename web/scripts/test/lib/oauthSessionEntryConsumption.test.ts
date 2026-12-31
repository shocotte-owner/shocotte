import {
  consumeOAuthSessionEntryTicket,
  type OAuthSessionEntryConsumptionContext,
} from '@/lib/oauthSessionEntryConsumption';
import { issueOAuthSessionEntryTicket } from '@/lib/oauthSessionEntryTicket';
import type { Session } from '@/lib/types';
import assert from 'node:assert/strict';
import { after, describe, it, mock } from 'node:test';

const previousSecret = process.env.SHOCOTTE_THEME_MCP_OAUTH_ENTRY_SECRET;
process.env.SHOCOTTE_THEME_MCP_OAUTH_ENTRY_SECRET = 'test-consumption-secret';
after(() => {
  if (previousSecret === undefined)
    delete process.env.SHOCOTTE_THEME_MCP_OAUTH_ENTRY_SECRET;
  else process.env.SHOCOTTE_THEME_MCP_OAUTH_ENTRY_SECRET = previousSecret;
});
const PATH =
  '/oauth/authorize?resource=https://example.test/mcp/theme&state=original';
const ADMIN: Session = {
  user: {
    id: 1,
    name: 'Admin',
    email: 'admin@example.test',
    role: 'admin',
    canAccessBackend: true,
  },
  abilities: [],
};

/** 実際の消費処理に Cookie とセッション読み取りを渡す */
function fixture(session: Session) {
  const used = new Set<string>();
  const ticket = issueOAuthSessionEntryTicket(PATH);
  assert.ok(ticket);
  const context: OAuthSessionEntryConsumptionContext = {
    session: async () => session,
    isUsed: (jti) => used.has(jti),
    markUsed: (payload) => {
      used.add(payload.jti);
    },
  };
  return { ticket, context, used };
}

describe('OAuth session entry consumption', () => {
  /** ゲストと追加認証待ちは消費せず、会員にも戻り先を返さない */
  it('does not consume before completed admin authentication', async () => {
    const entry = fixture({ user: null, abilities: [] });
    assert.deepEqual(
      await consumeOAuthSessionEntryTicket(entry.ticket, entry.context),
      { status: 401 },
    );
    assert.equal(entry.used.size, 0);
    entry.context.session = async () => ({
      ...ADMIN,
      user: { ...ADMIN.user!, role: 'customer', canAccessBackend: false },
    });
    assert.deepEqual(
      await consumeOAuthSessionEntryTicket(entry.ticket, entry.context),
      { status: 403 },
    );
    assert.equal(entry.used.size, 0);
    entry.context.session = async () => ADMIN;
    assert.deepEqual(
      await consumeOAuthSessionEntryTicket(entry.ticket, entry.context),
      { status: 200, returnPath: PATH },
    );
    assert.equal(entry.used.size, 1);
    assert.deepEqual(
      await consumeOAuthSessionEntryTicket(entry.ticket, entry.context),
      { status: 404 },
    );
  });

  /** 署名と期限が不正なら認証読み取りや Cookie 書き込みもしない */
  it('rejects tampering and the exact expiration time', async () => {
    const entry = fixture(ADMIN);
    entry.context.session = async () => {
      throw new Error('Must not read session');
    };
    assert.deepEqual(
      await consumeOAuthSessionEntryTicket(`${entry.ticket}x`, entry.context),
      { status: 404 },
    );
    const expired = issueOAuthSessionEntryTicket(PATH, {
      nowMs: Date.now() - 600000,
    });
    assert.ok(expired);
    assert.deepEqual(
      await consumeOAuthSessionEntryTicket(expired, entry.context),
      { status: 404 },
    );
    assert.equal(entry.used.size, 0);
  });

  /** セッション照合中に期限を過ぎても消費しない */
  it('rechecks expiration after the session has been resolved', async () => {
    const entry = fixture(ADMIN);
    const now = Date.now();
    entry.context.session = async () => {
      mock.method(Date, 'now', () => now + 601000);
      return ADMIN;
    };
    try {
      assert.deepEqual(
        await consumeOAuthSessionEntryTicket(entry.ticket, entry.context),
        { status: 404 },
      );
      assert.equal(entry.used.size, 0);
    } finally {
      mock.restoreAll();
    }
  });

  /** Core が利用できない場合は消費状態を書き込まない */
  it('does not consume on session lookup failure', async () => {
    const entry = fixture(ADMIN);
    entry.context.session = async () => {
      throw new Error('Core unavailable');
    };
    await assert.rejects(
      consumeOAuthSessionEntryTicket(entry.ticket, entry.context),
    );
    assert.equal(entry.used.size, 0);
  });
});
