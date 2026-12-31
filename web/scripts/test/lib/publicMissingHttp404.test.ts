import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

const webSrc = join(dirname(fileURLToPath(import.meta.url)), '../../../src');

/**
 * サイト公開ページのソースを読む
 *
 * @param relative `app/(site)/` からの相対パス
 */
function readSiteSource(relative: string): string {
  return readFileSync(join(webSrc, 'app/(site)', relative), 'utf8');
}

describe('public missing HTTP 404 contract', () => {
  /** `(site)/not-found` が欠け本文を描き、ルート not-found にテーマを載せない */
  it('keeps themed missing UI under (site)/not-found', () => {
    const siteNotFound = readSiteSource('not-found.tsx');
    assert.match(siteNotFound, /renderPublicMissingOrNotFound/);
    assert.doesNotMatch(siteNotFound, /ThemeLayout/);
  });

  /**
   * 届け先は本文を 200 で return せず HTTP 404 境界へ送る
   */
  it('routes missing pages through triggerPublicMissingHttpNotFound', () => {
    const paths = [
      'resolve/[slug]/page.tsx',
      'articles/page.tsx',
      'articles/[slug]/page.tsx',
      'forms/[slug]/page.tsx',
    ];

    for (const relative of paths) {
      const source = readSiteSource(relative);
      assert.match(
        source,
        /triggerPublicMissingHttpNotFound/,
        `${relative} must trigger HTTP 404`,
      );
      assert.doesNotMatch(
        source,
        /return renderPublicMissingOrNotFound/,
        `${relative} must not return missing body with 200`,
      );
    }
  });

  /** ヘルパは notFound を呼ぶ */
  it('triggerPublicMissingHttpNotFound calls notFound', () => {
    const source = readFileSync(
      join(webSrc, 'themes/_shared/pages/renderPublicNotFoundPage.tsx'),
      'utf8',
    );
    assert.match(source, /export function triggerPublicMissingHttpNotFound/);
    assert.match(source, /notFound\(\)/);
  });
});
