/** OAuth 入口 ticket を管理認証の完了後に消費する */
import { fetchSession } from '@/lib/auth';
import { consumeOAuthSessionEntryTicket } from '@/lib/oauthSessionEntryConsumption';
import { oauthSessionEntryUsedCookieName } from '@/lib/oauthSessionEntryTicket';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

/** ログイン成功後に ticket を消費し、戻す authorize パスを返す */
export async function POST(
  request: Request,
  context: { params: Promise<{ ticket: string }> },
): Promise<Response> {
  const { ticket } = await context.params;
  const jar = await cookies();
  const result = await consumeOAuthSessionEntryTicket(ticket, {
    session: fetchSession,
    /** 同じブラウザーで消費済みか */
    isUsed: (jti) =>
      jar.get(oauthSessionEntryUsedCookieName(jti))?.value === '1',
    /** 有効期間内だけ消費済み Cookie を保持する */
    markUsed(payload) {
      jar.set(oauthSessionEntryUsedCookieName(payload.jti), '1', {
        httpOnly: true,
        secure:
          new URL(request.url).protocol === 'https:' ||
          request.headers.get('x-forwarded-proto') === 'https',
        sameSite: 'lax',
        path: '/',
        maxAge: Math.max(1, payload.exp - Math.floor(Date.now() / 1000)),
      });
    },
  });
  if (result.status !== 200)
    return new NextResponse(null, {
      status: result.status,
      headers: { 'Cache-Control': 'no-store' },
    });
  return NextResponse.json(
    { returnPath: result.returnPath },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
