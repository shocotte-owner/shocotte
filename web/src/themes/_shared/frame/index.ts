import type { ThemeFrame } from '@/themes/_shared/contracts';
import { SiteFooter } from './SiteFooter';
import { SiteNav } from './SiteNav';
import { SiteUserMenu } from './SiteUserMenu';

/** テーマ未指定時の frame フォールバック */
export const defaultFrame: ThemeFrame = {
  SiteNav,
  SiteUserMenu,
  SiteFooter,
};
