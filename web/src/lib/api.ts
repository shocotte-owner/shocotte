import { PUBLIC_LOCALE_HEADER_NAME } from '@/lib/publicLocaleCookie';
import { headers } from 'next/headers';

/**
 * サーバ側からコアの /api を叩く共通クライアント
 *
 * SSR 中は訪問者の Cookie を引き継いで会員セッションを共有する。同一オリジン運用
 * では相対パス /api を用い、Next の rewrites がコアへプロキシする
 */
const CORE_ORIGIN = process.env.CORE_ORIGIN ?? 'http://127.0.0.1:8000';

/**
 * サーバコンポーネントからコア API を取得する（訪問者 Cookie を転送）
 */
export async function coreFetch<T>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  const incoming = await headers();
  const cookie = incoming.get('cookie') ?? '';
  const publicLocale = incoming.get(PUBLIC_LOCALE_HEADER_NAME);

  // Sanctum の stateful 判定（EnsureFrontendRequestsAreStateful）は Origin/Referer の
  // ホストが sanctum.stateful に一致するときだけセッションを開始する。SSR からの
  // サーバ間 fetch には Origin/Referer が付かないため、アクセス中ホストを Referer として
  // 明示し、Cookie セッションで認証させる
  const host = incoming.get('host') ?? 'localhost:3000';
  const forwardedProto = incoming.get('x-forwarded-proto') ?? 'http';
  const referer = `${forwardedProto}://${host}`;

  const res = await fetch(`${CORE_ORIGIN}/api${path}`, {
    ...init,
    headers: {
      accept: 'application/json',
      cookie,
      referer,
      origin: referer,
      ...(publicLocale ? { [PUBLIC_LOCALE_HEADER_NAME]: publicLocale } : {}),
      ...(init?.headers ?? {}),
    },
    cache: 'no-store',
  });

  if (!res.ok) {
    throw new ApiError(
      res.status,
      `コア API 応答エラー: ${res.status} ${path}`,
    );
  }

  return (await res.json()) as T;
}

/**
 * 404 等を握って null に落としたいとき用（未存在は例外にしない）
 */
export async function coreFetchOrNull<T>(path: string): Promise<T | null> {
  try {
    return await coreFetch<T>(path);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) {
      return null;
    }
    throw e;
  }
}

/** サーバー側 fetch 用 HTTP エラー */
export class ApiError extends Error {
  /** HTTP ステータスとメッセージを保持 */
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}
