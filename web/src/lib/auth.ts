import { cache } from 'react';

import { coreFetch } from './api';
import type { Session } from './types';

/**
 * 製品版（管理ログアウトカード用）。失敗時は 1.0.1
 */
export async function fetchProductVersion(): Promise<string> {
  try {
    const payload = await coreFetch<{ version: string }>(
      '/public/product-version',
    );

    return payload.version || '1.0.1';
  } catch {
    return '1.0.1';
  }
}

/**
 * 現在の認証セッション（user + abilities）をサーバ側で取得する
 *
 * 同一リクエスト内は React cache で共有する（layout と sanitize の重複取得を避ける）
 */
export const fetchSession = cache(async (): Promise<Session> => {
  try {
    return await coreFetch<Session>('/auth/me');
  } catch {
    return { user: null, abilities: [] };
  }
});

/**
 * 管理ログインの現在の URL セグメントを取得する（既定は "login"）。
 * サイト設定 admin_login_path で秘匿されている場合はその値
 */
export async function fetchAdminLoginSegment(): Promise<string> {
  try {
    const { segment } = await coreFetch<{ segment: string }>(
      '/admin/login-path',
    );
    return segment || 'login';
  } catch {
    return 'login';
  }
}
