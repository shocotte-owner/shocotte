import ja from '@/lib/locales/public/ja.json';
import { makePublicTranslate, translatePublic } from '@/lib/publicI18nHelpers';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

describe('publicI18nHelpers', () => {
  const dict = ja as Record<string, unknown>;

  /** 未知キーはキー文字列を返す */
  it('translatePublic returns key when missing', () => {
    assert.equal(translatePublic(dict, 'ui.missing.key'), 'ui.missing.key');
  });

  /** ネストキーを解決する */
  it('translatePublic resolves nested keys', () => {
    assert.equal(translatePublic(dict, 'ui.common.loading'), '読み込み中…');
  });

  /** 補間パラメータを置換する */
  it('translatePublic interpolates params', () => {
    assert.equal(
      translatePublic(dict, 'ui.member.password.minLength', { min: 8 }),
      '8文字以上',
    );
  });

  /** makePublicTranslate は辞書を束ねる */
  it('makePublicTranslate binds dictionary', () => {
    const t = makePublicTranslate(dict);
    assert.equal(t('ui.member.nav.login'), 'ログイン');
    assert.equal(t('ui.member.password.minLength', { min: 10 }), '10文字以上');
  });
});
