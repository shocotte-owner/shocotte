import type { AdminNavItem } from '@/components/admin/adminNav';
import type { ModuleKey } from '@/modules/keys';
import type { ReactNode } from 'react';

/**
 * オプションモジュール manifest（管理 nav）
 *
 * 公開ヘッダー注入は `siteFrameRegistry`（管理 layout が client を引かない）
 */
export interface AdminModuleManifest {
  key: ModuleKey;
  navItems?: AdminNavItem[];
}

/** 公開 frame 合成結果 */
export interface SiteFrameContext {
  headerExtras: ReactNode;
}
