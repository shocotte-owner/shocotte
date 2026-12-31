import { buildBreadcrumbItems, isBreadcrumbEnabled } from '@/lib/breadcrumb';
import { buildBreadcrumbListJsonLd } from '@/lib/breadcrumbJsonLd';
import { getSiteBaseUrl } from '@/lib/siteMetadata';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

describe('lib/breadcrumb', () => {
  /** OFF のときは null */
  it('returns null when breadcrumbEnabled is off', () => {
    assert.equal(isBreadcrumbEnabled({ breadcrumbEnabled: '0' }), false);
    assert.equal(
      buildBreadcrumbItems({ breadcrumbEnabled: '0', siteName: 'Acme' }, [
        { label: 'About' },
      ]),
      null,
    );
  });

  /** ON のときサイト名を先頭に付ける */
  it('prefixes site name when enabled', () => {
    const items = buildBreadcrumbItems(
      { breadcrumbEnabled: '1', siteName: 'Acme' },
      [{ label: 'News', href: '/articles' }, { label: 'Hello' }],
    );
    assert.deepEqual(items, [
      { label: 'Acme', href: '/' },
      { label: 'News', href: '/articles' },
      { label: 'Hello' },
    ]);
  });

  /** JSON-LD は ListItem と position を持つ */
  it('builds BreadcrumbList json-ld', () => {
    const json = buildBreadcrumbListJsonLd([
      { label: 'Acme', href: '/' },
      { label: 'About' },
    ]);
    assert.equal(json['@type'], 'BreadcrumbList');
    const list = json.itemListElement as Array<Record<string, unknown>>;
    assert.equal(list.length, 2);
    assert.equal(list[0]?.position, 1);
    assert.equal(list[0]?.item, `${getSiteBaseUrl()}/`);
    assert.equal(list[1]?.name, 'About');
    assert.equal(list[1]?.item, undefined);
  });
});
