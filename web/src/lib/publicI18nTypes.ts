/** 利用可能な公開 locale */
export interface PublicLocaleOption {
  code: string;
  label: string;
}

/** GET /api/public/i18n の Wire 形 */
export interface PublicI18nPayload {
  locale: string;
  i18nEnabled: boolean;
  primaryLocale: string;
  fallbackLocale: string;
  availableLocales: PublicLocaleOption[];
}
