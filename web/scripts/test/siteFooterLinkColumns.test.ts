import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  filterPublicFooterLinkColumns,
  isAdminAreaFooterHref,
  parseFooterLinkColumns,
  parseFooterLinkColumnsForEdit,
  serializeFooterLinkColumns,
} from '@/lib/siteFooterLinkColumns';

describe('siteFooterLinkColumns', () => {
  /** 有効 JSON をパースする */
  it('parses valid columns for public display', () => {
    const json = serializeFooterLinkColumns([
      {
        title: 'サービス',
        links: [{ label: 'お問い合わせ', href: '/contact' }],
      },
    ]);
    const columns = parseFooterLinkColumns(json);

    assert.equal(columns.length, 1);
    assert.equal(columns[0]?.title, 'サービス');
    assert.equal(columns[0]?.links[0]?.href, '/contact');
  });

  /** 不正 JSON は空配列 */
  it('returns empty array for invalid json', () => {
    assert.deepEqual(parseFooterLinkColumns('{bad'), []);
    assert.deepEqual(parseFooterLinkColumns('null'), []);
  });

  /** 編集用パースは空リンク行を許容 */
  it('parseForEdit keeps draft rows', () => {
    const columns = parseFooterLinkColumnsForEdit('[]');
    assert.deepEqual(columns, []);
  });

  /** serialize は parse と往復可能 */
  it('round-trips through serialize', () => {
    const source = [
      {
        title: '会社情報',
        links: [
          { label: '会社概要', href: '/about' },
          { label: '採用', href: '/careers' },
        ],
      },
    ];
    const json = serializeFooterLinkColumns(source);
    assert.deepEqual(parseFooterLinkColumns(json), source);
  });

  /** 管理パス href を検出する */
  it('detects admin area href', () => {
    assert.equal(isAdminAreaFooterHref('/admin/login', 'admin'), true);
    assert.equal(isAdminAreaFooterHref('/custom-admin', 'custom-admin'), true);
    assert.equal(isAdminAreaFooterHref('/contact', 'admin'), false);
  });

  /** 管理パスリンクを列から除外する */
  it('filters admin links from columns', () => {
    const filtered = filterPublicFooterLinkColumns(
      [
        {
          title: 'Links',
          links: [
            { label: 'Admin', href: '/admin' },
            { label: 'Contact', href: '/contact' },
          ],
        },
      ],
      'admin',
    );

    assert.equal(filtered.length, 1);
    assert.equal(filtered[0]?.links.length, 1);
    assert.equal(filtered[0]?.links[0]?.href, '/contact');
  });
});
