import {
  PUBLIC_LOCALE_COOKIE_NAME,
  readPublicLocaleCookie,
  writePublicLocaleCookie,
} from '@/lib/publicLocaleCookie';
import assert from 'node:assert/strict';
import { afterEach, before, describe, it } from 'node:test';

describe('publicLocaleCookie', () => {
  let cookieStore = '';

  before(() => {
    Object.defineProperty(globalThis, 'document', {
      configurable: true,
      value: {
        get cookie() {
          return cookieStore;
        },
        set cookie(value: string) {
          cookieStore = value;
        },
      },
    });
  });

  afterEach(() => {
    cookieStore = '';
  });

  /** 未設定時は null */
  it('returns null when cookie is unset', () => {
    assert.equal(readPublicLocaleCookie(), null);
  });

  /** 書き込んだ locale を読み取れる */
  it('reads written locale', () => {
    writePublicLocaleCookie('en');
    assert.equal(readPublicLocaleCookie(), 'en');
  });

  /** 空文字は書き込まない */
  it('does not write empty locale', () => {
    writePublicLocaleCookie('');
    assert.equal(readPublicLocaleCookie(), null);
    assert.equal(cookieStore, '');
  });

  /** Cookie 名は Core と同値 */
  it('uses the same cookie name as Core PublicLocaleCookie', () => {
    assert.equal(PUBLIC_LOCALE_COOKIE_NAME, 'shocotte_public_locale');
  });
});
