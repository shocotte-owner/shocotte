import { PublicLocaleHeaderExtras } from '@/components/site/PublicLocaleHeaderExtras';
import { canAccessBackend } from '@/lib/abilities';
import { fetchSession } from '@/lib/auth';
import { fetchEnabledModules } from '@/lib/modules';
import { fetchPublicI18n } from '@/lib/publicI18nServer';
import type { PublicI18nPayload } from '@/lib/publicI18nTypes';
import { fetchSettings } from '@/lib/settings';
import { resolveSiteHeaderExtras } from '@/modules/siteFrameRegistry';
import { createElement } from 'react';
import type { ResolvedTheme } from '../contracts';
import { resolveTheme } from '../resolveTheme';

/** 公開サイトレイアウト用コンテキスト */
export interface SiteLayoutContext {
  theme: ResolvedTheme;
  settings: Awaited<ReturnType<typeof fetchSettings>>;
  session: Awaited<ReturnType<typeof fetchSession>>;
  canAccessBackend: boolean;
  publicI18n: PublicI18nPayload;
  headerExtras: Awaited<
    ReturnType<typeof resolveSiteHeaderExtras>
  >['headerExtras'];
}

/**
 * 公開サイトレイアウト用データ取得
 */
export async function loadSiteLayoutContext(): Promise<SiteLayoutContext> {
  const [session, settings, enabledModules, publicI18n] = await Promise.all([
    fetchSession(),
    fetchSettings(),
    fetchEnabledModules(),
    fetchPublicI18n(),
  ]);
  const theme = await resolveTheme(settings);
  const { headerExtras: moduleHeaderExtras } =
    resolveSiteHeaderExtras(enabledModules);
  // モジュール（カート等）→ 言語切替。取込テーマが shrink-0 一枠に包んでも間隔が付くよう flex+gap
  const headerExtras = createElement(
    'div',
    {
      className: 'flex shrink-0 items-center gap-2 sm:gap-3',
      'data-shocotte-header-extras': 'cluster',
    },
    moduleHeaderExtras,
    createElement(PublicLocaleHeaderExtras),
  );

  return {
    session,
    settings,
    theme,
    canAccessBackend: canAccessBackend(session),
    publicI18n,
    headerExtras,
  };
}
