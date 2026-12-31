import { resolveSiteHeaderExtras } from '@/modules/siteFrameRegistry';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

/**
 * ec の siteFrame と合成の否定形
 */
describe('resolveSiteHeaderExtras', () => {
  /** ec OFF では headerExtras が null */
  it('returns null when ec is disabled', () => {
    const { headerExtras } = resolveSiteHeaderExtras([]);
    assert.equal(headerExtras, null);
  });

  /** ec ON では headerExtras が載る（カート siteFrame） */
  it('includes ec siteFrame when ec is enabled', () => {
    const { headerExtras } = resolveSiteHeaderExtras(['ec']);
    assert.notEqual(headerExtras, null);
  });

  /** rbac だけでは公開 frame を足さない */
  it('returns null when only rbac is enabled', () => {
    const { headerExtras } = resolveSiteHeaderExtras(['rbac']);
    assert.equal(headerExtras, null);
  });
});
