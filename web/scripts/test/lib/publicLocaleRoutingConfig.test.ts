import {
  PUBLIC_LOCALE_ROUTING_FALLBACK,
  publicLocaleRoutingConfigFromPayload,
} from '@/lib/publicLocaleRoutingConfig';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

describe('publicLocaleRoutingConfigFromPayload', () => {
  /** 正規の i18n 応答を読む */
  it('reads enabled locales from the public i18n payload', () => {
    assert.deepEqual(
      publicLocaleRoutingConfigFromPayload({
        locale: 'ja',
        i18nEnabled: true,
        primaryLocale: 'ja',
        fallbackLocale: 'ja',
        availableLocales: [
          { code: 'ja', label: '日本語' },
          { code: 'en', label: 'English' },
        ],
      }),
      {
        i18nEnabled: true,
        primaryLocale: 'ja',
        availableLocales: ['ja', 'en'],
      },
    );
  });

  /** 壊れた応答はプレフィックスなしに落とす */
  it('falls back when the payload is not an object', () => {
    assert.deepEqual(
      publicLocaleRoutingConfigFromPayload(null),
      PUBLIC_LOCALE_ROUTING_FALLBACK,
    );
    assert.deepEqual(
      publicLocaleRoutingConfigFromPayload('en'),
      PUBLIC_LOCALE_ROUTING_FALLBACK,
    );
  });

  /** i18nEnabled が true 以外なら OFF */
  it('treats missing i18nEnabled as off', () => {
    const config = publicLocaleRoutingConfigFromPayload({
      primaryLocale: 'en',
      availableLocales: [{ code: 'en' }],
    });
    assert.equal(config.i18nEnabled, false);
    assert.equal(config.primaryLocale, 'en');
    assert.deepEqual(config.availableLocales, ['en']);
  });
});
