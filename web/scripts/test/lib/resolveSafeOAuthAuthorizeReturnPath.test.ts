import { resolveSafeOAuthAuthorizeReturnPath } from '@/lib/resolveSafeOAuthAuthorizeReturnPath';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

describe('resolveSafeOAuthAuthorizeReturnPath', () => {
  /** authorize 以外は落とす */
  it('rejects non-authorize same-site paths', () => {
    assert.equal(resolveSafeOAuthAuthorizeReturnPath('/admin/dashboard'), '/');
    assert.equal(resolveSafeOAuthAuthorizeReturnPath('/'), '/');
    assert.equal(
      resolveSafeOAuthAuthorizeReturnPath(
        'https://evil.example/oauth/authorize',
      ),
      '/',
    );
  });

  /** authorize とクエリだけ許可する */
  it('allows /oauth/authorize with query', () => {
    assert.equal(
      resolveSafeOAuthAuthorizeReturnPath('/oauth/authorize'),
      '/oauth/authorize',
    );
    assert.equal(
      resolveSafeOAuthAuthorizeReturnPath(
        '/oauth/authorize?client_id=x&state=y',
      ),
      '/oauth/authorize?client_id=x&state=y',
    );
  });
});
