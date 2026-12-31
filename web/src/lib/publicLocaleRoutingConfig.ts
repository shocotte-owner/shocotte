/**
 * middleware が使う公開 locale 設定（i18n API の一部）
 */

/** 公開 URL の locale プレフィックス判定に使う設定 */
export type PublicLocaleRoutingConfig = {
  i18nEnabled: boolean;
  primaryLocale: string;
  availableLocales: readonly string[];
};

/** i18n API が使えないときの設定（プレフィックスなし） */
export const PUBLIC_LOCALE_ROUTING_FALLBACK: PublicLocaleRoutingConfig = {
  i18nEnabled: false,
  primaryLocale: 'ja',
  availableLocales: ['ja'],
};

const CORE_ORIGIN = process.env.CORE_ORIGIN ?? 'http://127.0.0.1:8000';

/**
 * GET /api/public/i18n の JSON からルーティング設定を取る
 *
 * @param payload API 応答
 */
export function publicLocaleRoutingConfigFromPayload(
  payload: unknown,
): PublicLocaleRoutingConfig {
  if (payload === null || typeof payload !== 'object') {
    return PUBLIC_LOCALE_ROUTING_FALLBACK;
  }

  const record = payload as Record<string, unknown>;
  const i18nEnabled = record.i18nEnabled === true;
  const primaryRaw = record.primaryLocale;
  const primaryLocale =
    typeof primaryRaw === 'string' && primaryRaw.trim() !== ''
      ? primaryRaw.trim()
      : PUBLIC_LOCALE_ROUTING_FALLBACK.primaryLocale;
  const availableLocales = parseAvailableLocaleCodes(record.availableLocales);

  if (availableLocales.length === 0) {
    return {
      i18nEnabled,
      primaryLocale,
      availableLocales: [primaryLocale],
    };
  }

  return { i18nEnabled, primaryLocale, availableLocales };
}

/**
 * Core から公開 locale ルーティング設定を読む
 */
export async function loadPublicLocaleRoutingConfig(): Promise<PublicLocaleRoutingConfig> {
  try {
    const res = await fetch(`${CORE_ORIGIN}/api/public/i18n`, {
      headers: { accept: 'application/json' },
      cache: 'no-store',
    });
    if (!res.ok) {
      return PUBLIC_LOCALE_ROUTING_FALLBACK;
    }

    return publicLocaleRoutingConfigFromPayload(await res.json());
  } catch {
    return PUBLIC_LOCALE_ROUTING_FALLBACK;
  }
}

/**
 * availableLocales をコード配列にする
 *
 * @param raw API の availableLocales
 */
function parseAvailableLocaleCodes(raw: unknown): string[] {
  if (!Array.isArray(raw)) {
    return [];
  }

  const codes: string[] = [];
  for (const item of raw) {
    const code = localeCodeFromAvailableItem(item);
    if (code !== null) {
      codes.push(code);
    }
  }

  return codes;
}

/**
 * 1 件から locale コードを取る
 *
 * @param item 文字列または `{ code }`
 */
function localeCodeFromAvailableItem(item: unknown): string | null {
  if (typeof item === 'string') {
    const code = item.trim();
    return code === '' ? null : code;
  }

  if (item === null || typeof item !== 'object' || !('code' in item)) {
    return null;
  }

  const codeRaw = (item as { code: unknown }).code;
  if (typeof codeRaw !== 'string') {
    return null;
  }

  const code = codeRaw.trim();
  return code === '' ? null : code;
}
