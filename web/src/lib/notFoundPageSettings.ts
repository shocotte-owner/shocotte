import type { TranslatableWire } from '@/lib/types';

/** 管理: 404 専用ページ API 応答 */
export type AdminNotFoundPageWire = {
  registered: boolean;
  title: TranslatableWire;
  body: TranslatableWire;
};

/** 404 専用ページの translatable フィールドキー */
export const NOT_FOUND_PAGE_TRANSLATABLE_WIRE_KEYS = ['title', 'body'] as const;
