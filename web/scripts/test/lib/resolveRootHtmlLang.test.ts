import { resolveRootHtmlLang } from '@/lib/resolveRootHtmlLang';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

describe('resolveRootHtmlLang', () => {
  /** 公開パスは訪問者 locale を載せる */
  it('uses public locale on site paths', () => {
    assert.equal(
      resolveRootHtmlLang({
        pathname: '/',
        adminBase: 'admin',
        publicLocale: 'en',
      }),
      'en',
    );
    assert.equal(
      resolveRootHtmlLang({
        pathname: '/articles/hello',
        adminBase: 'admin',
        publicLocale: 'ja',
      }),
      'ja',
    );
  });

  /** 管理パスは公開 locale が en でも ja（Admin locale と混ぜない） */
  it('forces ja on admin paths even when public locale is en', () => {
    assert.equal(
      resolveRootHtmlLang({
        pathname: '/admin',
        adminBase: 'admin',
        publicLocale: 'en',
      }),
      'ja',
    );
    assert.equal(
      resolveRootHtmlLang({
        pathname: '/admin/dashboard',
        adminBase: 'admin',
        publicLocale: 'en',
      }),
      'ja',
    );
  });

  /** 秘匿管理パスでも第1セグメント一致なら ja */
  it('forces ja when SHOCOTTE_ADMIN_PATH is not admin', () => {
    assert.equal(
      resolveRootHtmlLang({
        pathname: '/ops-console/settings',
        adminBase: 'ops-console',
        publicLocale: 'en',
      }),
      'ja',
    );
    assert.equal(
      resolveRootHtmlLang({
        pathname: '/admin/dashboard',
        adminBase: 'ops-console',
        publicLocale: 'en',
      }),
      'en',
    );
  });

  /** 会員は公開面。訪問者 locale を載せる */
  it('uses public locale on member paths', () => {
    assert.equal(
      resolveRootHtmlLang({
        pathname: '/member/login',
        adminBase: 'admin',
        publicLocale: 'en',
      }),
      'en',
    );
  });

  /** 空の publicLocale は ja に落とす */
  it('falls back to ja when public locale is blank', () => {
    assert.equal(
      resolveRootHtmlLang({
        pathname: '/',
        adminBase: 'admin',
        publicLocale: '  ',
      }),
      'ja',
    );
  });
});
