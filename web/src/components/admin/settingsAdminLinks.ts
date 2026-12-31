import type { Ability } from '@/lib/types';

/** 設定ハブ／横サブナビが共有するリンク */
export const SETTINGS_ADMIN_LINKS = [
  {
    href: '/admin/settings',
    labelKey: 'ui.nav.settingsOverview',
    ability: 'settings.manage',
  },
  {
    href: '/admin/settings/general',
    labelKey: 'ui.nav.settingsGeneral',
    titleKey: 'ui.pageMeta.settingsGeneral.title',
    descriptionKey: 'ui.pageMeta.settingsGeneral.description',
    ability: 'settings.manage',
  },
  {
    href: '/admin/settings/theme',
    labelKey: 'ui.nav.settingsTheme',
    titleKey: 'ui.pageMeta.settingsTheme.title',
    descriptionKey: 'ui.pageMeta.settingsTheme.description',
    ability: 'settings.manage',
  },
  {
    href: '/admin/settings/member',
    labelKey: 'ui.nav.settingsMember',
    titleKey: 'ui.pageMeta.settingsMember.title',
    descriptionKey: 'ui.pageMeta.settingsMember.description',
    ability: 'settings.manage',
  },
  {
    href: '/admin/settings/public-locale',
    labelKey: 'ui.nav.settingsPublicLocale',
    titleKey: 'ui.pageMeta.settingsPublicLocale.title',
    descriptionKey: 'ui.pageMeta.settingsPublicLocale.description',
    ability: 'settings.manage',
  },
  {
    href: '/admin/settings/mail',
    labelKey: 'ui.nav.settingsMail',
    titleKey: 'ui.pageMeta.settingsMail.title',
    descriptionKey: 'ui.pageMeta.settingsMail.description',
    ability: 'settings.manage',
  },
  {
    href: '/admin/settings/nav',
    labelKey: 'ui.nav.settingsNav',
    titleKey: 'ui.pageMeta.settingsNav.title',
    descriptionKey: 'ui.pageMeta.settingsNav.hubDescription',
    ability: 'settings.manage',
  },
  {
    href: '/admin/settings/footer',
    labelKey: 'ui.nav.settingsFooter',
    titleKey: 'ui.pageMeta.settingsFooter.title',
    descriptionKey: 'ui.pageMeta.settingsFooter.description',
    ability: 'settings.manage',
  },
  {
    href: '/admin/settings/not-found',
    labelKey: 'ui.nav.settingsNotFound',
    titleKey: 'ui.pageMeta.settingsNotFound.title',
    descriptionKey: 'ui.settings.notFoundPageDescription',
    ability: 'settings.manage',
  },
  {
    href: '/admin/settings/mcp',
    labelKey: 'ui.nav.settingsMcp',
    titleKey: 'ui.pageMeta.settingsMcp.title',
    descriptionKey: 'ui.pageMeta.settingsMcp.description',
    ability: 'settings.manage',
  },
  {
    href: '/admin/settings/initialize',
    labelKey: 'ui.nav.settingsInitialize',
    titleKey: 'ui.pageMeta.settingsInitialize.title',
    descriptionKey: 'ui.pageMeta.settingsInitialize.description',
    ability: 'settings.manage',
  },
] as const satisfies readonly {
  href: string;
  labelKey: string;
  titleKey?: string;
  descriptionKey?: string;
  ability: Ability;
}[];
