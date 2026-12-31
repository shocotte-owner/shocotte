import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  isValidThemeImportLocaleTag,
  isValidThemeImportStringKey,
} from '@/lib/themeImportLocales';
import { discoverThemeImportRequiredLocales } from '../../theme-import/theme-import-locales';

describe('theme-import/theme-import-locales', () => {
  /** 製品同梱の ja / en を列挙する */
  it('discovers ja and en from core/lang', () => {
    const locales = discoverThemeImportRequiredLocales();

    assert.deepEqual(locales, ['en', 'ja']);
  });

  /** 合法 locale タグを受理する */
  it('accepts valid locale tags', () => {
    assert.equal(isValidThemeImportLocaleTag('ja'), true);
    assert.equal(isValidThemeImportLocaleTag('en'), true);
    assert.equal(isValidThemeImportLocaleTag('pt-BR'), true);
  });

  /** 不正 locale タグを拒否する */
  it('rejects invalid locale tags', () => {
    assert.equal(isValidThemeImportLocaleTag(''), false);
    assert.equal(isValidThemeImportLocaleTag('bad locale'), false);
  });

  /** manifest strings キー形式を検証する */
  it('validates manifest string keys', () => {
    assert.equal(isValidThemeImportStringKey('memberLogin.lead'), true);
    assert.equal(isValidThemeImportStringKey('articleList.title'), true);
    assert.equal(isValidThemeImportStringKey('member-login'), false);
  });
});
