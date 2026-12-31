import {
  applyFooterLinkColumnsChange,
  encodeFooterHtmlSettingValue,
  hasFooterLocaleContent,
  parseFooterHtmlMap,
  parseFooterLinkColumnsDraft,
  projectFooterLinkColumnsForEdit,
  serializeFooterLinkColumnsDraft,
} from '@/lib/footerSettingsTranslatable';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

describe('footerSettingsTranslatable parse', () => {
  /** 単一言語 string title / label を主言語マップへ読む */
  it('parseFooterLinkColumnsDraft reads plain string labels', () => {
    const drafts = parseFooterLinkColumnsDraft(
      JSON.stringify([
        {
          title: 'サービス',
          links: [{ label: 'お問い合わせ', href: '/contact' }],
        },
      ]),
      'ja',
    );
    assert.equal(drafts.length, 1);
    assert.deepEqual(drafts[0]?.titleMap, { ja: 'サービス' });
    assert.deepEqual(drafts[0]?.links[0]?.labelMap, { ja: 'お問い合わせ' });
  });

  /** locale マップ title / label を読む */
  it('parseFooterLinkColumnsDraft reads locale map labels', () => {
    const drafts = parseFooterLinkColumnsDraft(
      JSON.stringify([
        {
          title: { ja: 'サービス', en: 'Services' },
          links: [
            {
              label: { ja: 'お問い合わせ', en: 'Contact' },
              href: '/contact',
            },
          ],
        },
      ]),
      'ja',
    );
    assert.deepEqual(drafts[0]?.titleMap, { ja: 'サービス', en: 'Services' });
    assert.deepEqual(drafts[0]?.links[0]?.labelMap, {
      ja: 'お問い合わせ',
      en: 'Contact',
    });
  });

  /** HTML 列の locale マップ JSON を読む */
  it('parseFooterHtmlMap reads locale map json', () => {
    const map = parseFooterHtmlMap(
      JSON.stringify({ ja: '<p>日本語</p>', en: '<p>English</p>' }),
      'ja',
    );
    assert.deepEqual(map, { ja: '<p>日本語</p>', en: '<p>English</p>' });
  });
});

describe('footerSettingsTranslatable project and apply', () => {
  /** 編集中 locale の表示値を投影する */
  it('projectFooterLinkColumnsForEdit picks edit locale', () => {
    const drafts = parseFooterLinkColumnsDraft(
      JSON.stringify([
        {
          title: { ja: 'サービス', en: 'Services' },
          links: [
            {
              label: { ja: 'お問い合わせ', en: 'Contact' },
              href: '/contact',
            },
          ],
        },
      ]),
      'ja',
    );
    const en = projectFooterLinkColumnsForEdit(drafts, 'en');
    assert.equal(en[0]?.title, 'Services');
    assert.equal(en[0]?.links[0]?.label, 'Contact');
  });

  /** 表示変更は編集中 locale だけ更新し他 locale を残す */
  it('applyFooterLinkColumnsChange updates only edit locale', () => {
    const drafts = parseFooterLinkColumnsDraft(
      JSON.stringify([
        {
          title: { ja: 'サービス', en: 'Services' },
          links: [
            {
              label: { ja: 'お問い合わせ', en: 'Contact' },
              href: '/contact',
            },
          ],
        },
      ]),
      'ja',
    );
    const next = applyFooterLinkColumnsChange(
      drafts,
      [
        {
          title: 'サービス改',
          links: [{ label: '問合せ改', href: '/contact-ja' }],
        },
      ],
      'ja',
    );
    assert.deepEqual(next[0]?.titleMap, { ja: 'サービス改', en: 'Services' });
    assert.deepEqual(next[0]?.links[0]?.labelMap, {
      ja: '問合せ改',
      en: 'Contact',
    });
    assert.equal(next[0]?.links[0]?.href, '/contact-ja');
  });

  /** 列削除後も残った列の他 locale 文言を保持する */
  it('applyFooterLinkColumnsChange keeps sibling locale maps on remove', () => {
    const drafts = parseFooterLinkColumnsDraft(
      JSON.stringify([
        {
          title: { ja: 'A', en: 'A-en' },
          links: [{ label: { ja: 'a', en: 'a-en' }, href: '/a' }],
        },
        {
          title: { ja: 'B', en: 'B-en' },
          links: [{ label: { ja: 'b', en: 'b-en' }, href: '/b' }],
        },
      ]),
      'ja',
    );
    const next = applyFooterLinkColumnsChange(
      drafts,
      [
        {
          title: 'B',
          links: [{ label: 'b', href: '/b' }],
        },
      ],
      'ja',
    );
    assert.equal(next.length, 1);
    assert.deepEqual(next[0]?.titleMap, { ja: 'B', en: 'B-en' });
  });
});

describe('footerSettingsTranslatable serialize', () => {
  /** ON 時は locale マップ Wire を残す */
  it('serializeFooterLinkColumnsDraft encodes locale maps when enabled', () => {
    const drafts = parseFooterLinkColumnsDraft(
      JSON.stringify([
        {
          title: { ja: 'サービス', en: 'Services' },
          links: [
            {
              label: { ja: 'お問い合わせ', en: 'Contact' },
              href: '/contact',
            },
          ],
        },
      ]),
      'ja',
    );
    const json = serializeFooterLinkColumnsDraft(drafts, true, 'ja');
    assert.deepEqual(JSON.parse(json), [
      {
        title: { ja: 'サービス', en: 'Services' },
        links: [
          {
            label: { ja: 'お問い合わせ', en: 'Contact' },
            href: '/contact',
          },
        ],
      },
    ]);
  });

  /** OFF でも非主言語が残るマップは JSON のまま */
  it('serializeFooterLinkColumnsDraft keeps non-primary locales when disabled', () => {
    const drafts = parseFooterLinkColumnsDraft(
      JSON.stringify([
        {
          title: { ja: 'サービス', en: 'Services' },
          links: [
            {
              label: { ja: 'お問い合わせ', en: 'Contact' },
              href: '/contact',
            },
          ],
        },
      ]),
      'ja',
    );
    const json = serializeFooterLinkColumnsDraft(drafts, false, 'ja');
    assert.deepEqual(JSON.parse(json), [
      {
        title: { ja: 'サービス', en: 'Services' },
        links: [
          {
            label: { ja: 'お問い合わせ', en: 'Contact' },
            href: '/contact',
          },
        ],
      },
    ]);
  });

  /** HTML encode は OFF でも非主言語を残す。主言語のみなら string */
  it('encodeFooterHtmlSettingValue preserves non-primary when disabled', () => {
    const map = { ja: '<p>日本語</p>', en: '<p>English</p>' };
    assert.equal(
      encodeFooterHtmlSettingValue(map, false, 'ja'),
      JSON.stringify(map),
    );
    assert.equal(
      encodeFooterHtmlSettingValue({ ja: '<p>日本語</p>' }, false, 'ja'),
      '<p>日本語</p>',
    );
    assert.deepEqual(
      JSON.parse(encodeFooterHtmlSettingValue(map, true, 'ja')),
      map,
    );
  });

  /** locale 入力有無の判定 */
  it('hasFooterLocaleContent detects filled values', () => {
    const drafts = parseFooterLinkColumnsDraft(
      JSON.stringify([
        {
          title: { ja: 'サービス', en: '' },
          links: [{ label: { ja: '', en: '' }, href: '/' }],
        },
      ]),
      'ja',
    );
    assert.equal(hasFooterLocaleContent({}, {}, drafts, 'ja'), true);
    assert.equal(
      hasFooterLocaleContent({ en: '<p>x</p>' }, {}, drafts, 'en'),
      true,
    );
    assert.equal(hasFooterLocaleContent({}, {}, drafts, 'en'), false);
  });
});
