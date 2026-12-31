import {
  parseThemeI18nDictionary,
  resolveThemeStringFromDictionary,
} from '@/lib/themeI18nResolve';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

const sampleDictionary = parseThemeI18nDictionary({
  'memberLogin.badge': { ja: 'Member', en: 'Member' },
  'memberLogin.lead': {
    ja: '文庫へ',
    en: 'Continue',
  },
});

describe('themeI18nResolve — parseThemeI18nDictionary', () => {
  /** 合法 JSON を辞書へ変換する */
  it('parses a valid theme i18n dictionary', () => {
    assert.equal(sampleDictionary['memberLogin.lead']?.en, 'Continue');
  });

  /** 不正キーは拒否する */
  it('rejects invalid string keys', () => {
    assert.throws(
      () =>
        parseThemeI18nDictionary({
          'member-login': { ja: 'x' },
        }),
      /invalid string key/i,
    );
  });

  /** 不正 locale は拒否する */
  it('rejects invalid locale codes', () => {
    assert.throws(
      () =>
        parseThemeI18nDictionary({
          'memberLogin.badge': { 'bad locale': 'x' },
        }),
      /locale code/i,
    );
  });
});

describe('themeI18nResolve — resolveThemeStringFromDictionary', () => {
  /** 訪問者 locale の値を返す */
  it('returns the visitor locale string when present', () => {
    assert.equal(
      resolveThemeStringFromDictionary(sampleDictionary, 'memberLogin.lead', {
        locale: 'en',
        fallbackLocale: 'ja',
        i18nEnabled: true,
        primaryLocale: 'ja',
      }),
      'Continue',
    );
  });

  /** 未入力 locale は fallback へ落ちる */
  it('falls back when visitor locale is missing', () => {
    assert.equal(
      resolveThemeStringFromDictionary(sampleDictionary, 'memberLogin.lead', {
        locale: 'fr',
        fallbackLocale: 'ja',
        i18nEnabled: true,
        primaryLocale: 'ja',
      }),
      '文庫へ',
    );
  });

  /** 多言語 OFF 時は主言語を優先する */
  it('uses primary locale when multilingual is disabled', () => {
    assert.equal(
      resolveThemeStringFromDictionary(sampleDictionary, 'memberLogin.lead', {
        locale: 'en',
        fallbackLocale: 'ja',
        i18nEnabled: false,
        primaryLocale: 'ja',
      }),
      '文庫へ',
    );
  });

  /** 辞書が無いときはキーを返す */
  it('returns the key when dictionary is null', () => {
    assert.equal(
      resolveThemeStringFromDictionary(null, 'memberLogin.lead', {
        locale: 'en',
        fallbackLocale: 'ja',
        i18nEnabled: true,
        primaryLocale: 'ja',
      }),
      'memberLogin.lead',
    );
  });

  /** 未知キーはキーを返す */
  it('returns the key when entry is missing', () => {
    assert.equal(
      resolveThemeStringFromDictionary(sampleDictionary, 'missing.key', {
        locale: 'en',
        fallbackLocale: 'ja',
        i18nEnabled: true,
        primaryLocale: 'ja',
      }),
      'missing.key',
    );
  });
});
