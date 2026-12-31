import { plainTextFromHtml } from '@/lib/siteMetadata';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

describe('plainTextFromHtml', () => {
  /** 通常 HTML とエディタでエスケープされた HTML のタグを概要へ混ぜない */
  it('removes raw and escaped HTML tags', () => {
    assert.equal(
      plainTextFromHtml(
        '<p>&lt;h2&gt;見出し&lt;/h2&gt;</p><p>&lt;p&gt;本文&lt;/p&gt;</p>',
      ),
      '見出し 本文',
    );
  });
});
