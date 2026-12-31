import { resolveSafeSameSitePath } from '@/lib/resolveSafeSameSitePath';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

describe('resolveSafeSameSitePath', () => {
  /** 同一サイトのパス・クエリ・ハッシュは通す */
  it('allows same-site paths including query and hash', () => {
    assert.equal(resolveSafeSameSitePath('/'), '/');
    assert.equal(
      resolveSafeSameSitePath('  /member/account  '),
      '/member/account',
    );
    assert.equal(
      resolveSafeSameSitePath('/articles?page=2'),
      '/articles?page=2',
    );
    assert.equal(
      resolveSafeSameSitePath('/articles#comments'),
      '/articles#comments',
    );
  });

  /** null・空・空白だけはトップへ */
  it('falls back to slash for missing or blank input', () => {
    assert.equal(resolveSafeSameSitePath(null), '/');
    assert.equal(resolveSafeSameSitePath(undefined), '/');
    assert.equal(resolveSafeSameSitePath(''), '/');
    assert.equal(resolveSafeSameSitePath('   '), '/');
  });

  /** 外部スキームとプロトコル相対は拒否する（回帰） */
  it('rejects schemes and protocol-relative urls', () => {
    assert.equal(
      resolveSafeSameSitePath('https://attacker.example/phishing'),
      '/',
    );
    assert.equal(resolveSafeSameSitePath('http://attacker.example/'), '/');
    assert.equal(resolveSafeSameSitePath('//attacker.example/phishing'), '/');
    assert.equal(resolveSafeSameSitePath('///attacker.example/phishing'), '/');
    assert.equal(resolveSafeSameSitePath('javascript:alert(1)'), '/');
    assert.equal(resolveSafeSameSitePath('data:text/html,x'), '/');
  });

  /** 先頭スラッシュが無い相対パスは拒否する */
  it('rejects paths that do not start with a slash', () => {
    assert.equal(resolveSafeSameSitePath('member/account'), '/');
    assert.equal(resolveSafeSameSitePath('\\attacker.example'), '/');
  });

  /** バックスラッシュと制御文字は拒否する */
  it('rejects backslash and control characters', () => {
    assert.equal(resolveSafeSameSitePath('/\\attacker.example'), '/');
    assert.equal(resolveSafeSameSitePath('/\nattacker.example'), '/');
    assert.equal(resolveSafeSameSitePath('/\t//attacker.example'), '/');
    assert.equal(resolveSafeSameSitePath('/foo\u0000bar'), '/');
  });

  /** 先頭がエンコードされた `/` でプロトコル相対になる値は拒否する */
  it('rejects values whose leading slash is an encoded separator', () => {
    assert.equal(resolveSafeSameSitePath('%2F%2Fattacker.example'), '/');
    assert.equal(resolveSafeSameSitePath('%252F%252Fattacker.example'), '/');
    assert.equal(resolveSafeSameSitePath('/%2F%2Fattacker.example'), '/');
    assert.equal(resolveSafeSameSitePath('/%252F%252Fattacker.example'), '/');
  });

  /** クエリの正当な %25 は再帰デコードせず残す */
  it('keeps encoded percent in the query after URLSearchParams.get', () => {
    const fromParams = new URLSearchParams(
      'redirect=%2Fsearch%3Fq%3D100%2525',
    ).get('redirect');
    assert.equal(fromParams, '/search?q=100%25');
    assert.equal(resolveSafeSameSitePath(fromParams), '/search?q=100%25');
    assert.equal(
      resolveSafeSameSitePath('/search?q=100%25'),
      '/search?q=100%25',
    );
    assert.equal(resolveSafeSameSitePath('/100%25-off'), '/100%25-off');
  });

  /** 壊れた percent-encoding は拒否する */
  it('rejects malformed percent-encoding', () => {
    assert.equal(resolveSafeSameSitePath('/%'), '/');
    assert.equal(resolveSafeSameSitePath('/foo%ZZbar'), '/');
  });

  /** 同一オリジンの奇妙なパス（ホストではない）は許可する */
  it('keeps a same-origin path that looks like a url', () => {
    assert.equal(
      resolveSafeSameSitePath('/https://example.com'),
      '/https://example.com',
    );
  });
});
