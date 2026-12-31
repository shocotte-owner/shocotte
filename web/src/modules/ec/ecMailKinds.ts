/** EC 購入者メール種別（Wire ネストキー） */
export type EcMailWireKind =
  'orderPlaced' | 'paymentReceived' | 'shipped' | 'cancelled';

/** プレビュー API の path 種別（snake） */
export type EcMailApiKind =
  'order_placed' | 'payment_received' | 'shipped' | 'cancelled';

/** 1 種別の文面＋送信 ON/OFF */
export type EcMailKindSettings = {
  enabled: boolean;
  subject: Record<string, string>;
  introHtml: Record<string, string>;
  footerHtml: Record<string, string>;
};

/** GET/PUT `/admin/ec/mail-settings` の Wire */
export type EcMailSettings = Record<EcMailWireKind, EcMailKindSettings>;

/** 種別定義（UI・drafts・プレビュー） */
export type EcMailKindDef = {
  wire: EcMailWireKind;
  apiKind: EcMailApiKind;
  headingKey: string;
  placeholdersKey: string;
  subjectSettingKey: string;
  introSettingKey: string;
  footerSettingKey: string;
};

/** 4 種別（表示順） */
export const EC_MAIL_KIND_DEFS: readonly EcMailKindDef[] = [
  {
    wire: 'orderPlaced',
    apiKind: 'order_placed',
    headingKey: 'ui.ec.mailOrderPlacedHeading',
    placeholdersKey: 'ui.ec.mailOrderPlacedPlaceholders',
    subjectSettingKey: 'mail_order_placed_subject',
    introSettingKey: 'mail_order_placed_intro_html',
    footerSettingKey: 'mail_order_placed_footer_html',
  },
  {
    wire: 'paymentReceived',
    apiKind: 'payment_received',
    headingKey: 'ui.ec.mailPaymentReceivedHeading',
    placeholdersKey: 'ui.ec.mailPaymentReceivedPlaceholders',
    subjectSettingKey: 'mail_payment_received_subject',
    introSettingKey: 'mail_payment_received_intro_html',
    footerSettingKey: 'mail_payment_received_footer_html',
  },
  {
    wire: 'shipped',
    apiKind: 'shipped',
    headingKey: 'ui.ec.mailShippedHeading',
    placeholdersKey: 'ui.ec.mailShippedPlaceholders',
    subjectSettingKey: 'mail_shipped_subject',
    introSettingKey: 'mail_shipped_intro_html',
    footerSettingKey: 'mail_shipped_footer_html',
  },
  {
    wire: 'cancelled',
    apiKind: 'cancelled',
    headingKey: 'ui.ec.mailCancelledHeading',
    placeholdersKey: 'ui.ec.mailCancelledPlaceholders',
    subjectSettingKey: 'mail_cancelled_subject',
    introSettingKey: 'mail_cancelled_intro_html',
    footerSettingKey: 'mail_cancelled_footer_html',
  },
] as const;

/** 空の locale マップ */
export function emptyLocaleMap(): Record<string, string> {
  return { ja: '', en: '' };
}

/** API 欠落時の安全な既定 */
export function emptyEcMailKindSettings(): EcMailKindSettings {
  return {
    enabled: true,
    subject: emptyLocaleMap(),
    introHtml: emptyLocaleMap(),
    footerHtml: emptyLocaleMap(),
  };
}

/** GET 応答を正規化する */
export function normalizeEcMailSettings(
  raw: Partial<EcMailSettings> | null | undefined,
): EcMailSettings {
  const base = {
    orderPlaced: emptyEcMailKindSettings(),
    paymentReceived: emptyEcMailKindSettings(),
    shipped: emptyEcMailKindSettings(),
    cancelled: emptyEcMailKindSettings(),
  };
  if (raw === null || raw === undefined) {
    return base;
  }

  return {
    orderPlaced: normalizeKind(raw.orderPlaced),
    paymentReceived: normalizeKind(raw.paymentReceived),
    shipped: normalizeKind(raw.shipped),
    cancelled: normalizeKind(raw.cancelled),
  };
}

/**
 * プレビュー用 drafts（snake 設定キー → 編集中 locale の文字列）
 */
export function buildEcMailPreviewDrafts(
  settings: EcMailSettings,
  editLocale: string,
): Record<string, string> {
  const drafts: Record<string, string> = {};
  for (const def of EC_MAIL_KIND_DEFS) {
    const kind = settings[def.wire];
    drafts[def.subjectSettingKey] = kind.subject[editLocale] ?? '';
    drafts[def.introSettingKey] = kind.introHtml[editLocale] ?? '';
    drafts[def.footerSettingKey] = kind.footerHtml[editLocale] ?? '';
  }

  return drafts;
}

/**
 * locale 入力状況サマリ用（設定キー → locale マップ）
 */
export function buildEcMailTextFieldMaps(
  settings: EcMailSettings,
): Record<string, Record<string, string>> {
  const maps: Record<string, Record<string, string>> = {};
  for (const def of EC_MAIL_KIND_DEFS) {
    const kind = settings[def.wire];
    maps[def.subjectSettingKey] = kind.subject;
    maps[def.introSettingKey] = kind.introHtml;
    maps[def.footerSettingKey] = kind.footerHtml;
  }

  return maps;
}

/** 1 種別を正規化する */
function normalizeKind(
  raw: EcMailKindSettings | undefined,
): EcMailKindSettings {
  if (raw === undefined) {
    return emptyEcMailKindSettings();
  }

  return {
    enabled: raw.enabled,
    subject: { ...emptyLocaleMap(), ...raw.subject },
    introHtml: { ...emptyLocaleMap(), ...raw.introHtml },
    footerHtml: { ...emptyLocaleMap(), ...raw.footerHtml },
  };
}
