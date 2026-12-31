import { isReservedPublicSlug, RESERVED_PUBLIC_SLUGS } from '@/lib/publicSlugs';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

describe('publicSlugs', () => {
  /** Core PublicResolveReservedSlug + articles と揃える（到達不能 slug を作らせない） */
  it('includes infra and resolve path segments', () => {
    for (const slug of [
      'admin',
      'member',
      'articles',
      'forms',
      'shop',
      'api',
      'resolve',
      'storage',
      'sanctum',
      'mcp',
      'oauth',
      '_next',
    ]) {
      assert.equal(
        RESERVED_PUBLIC_SLUGS.has(slug),
        true,
        `${slug} should be reserved`,
      );
      assert.equal(isReservedPublicSlug(slug), true);
      assert.equal(isReservedPublicSlug(slug.toUpperCase()), true);
    }
  });

  /** 通常の公開 slug は予約しない */
  it('allows ordinary content slugs', () => {
    assert.equal(isReservedPublicSlug('about'), false);
    assert.equal(isReservedPublicSlug('news'), false);
  });
});
