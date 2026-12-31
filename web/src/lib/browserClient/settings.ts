import { throwApiError } from './http';

/**
 * 公開サイト設定（Cookie 不要・ブラウザ用）
 *
 * HTTP 失敗・JSON 不正は throw する（空オブジェクトで握りつぶさない）
 */
export async function fetchPublicSettings(): Promise<
  Record<string, string | null>
> {
  const res = await fetch('/api/settings', {
    credentials: 'include',
    headers: { accept: 'application/json' },
  });
  if (!res.ok) {
    await throwApiError(res);
  }

  return (await res.json()) as Record<string, string | null>;
}
