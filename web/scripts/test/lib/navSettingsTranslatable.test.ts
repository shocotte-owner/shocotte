import {
  applyNavItemsChange,
  hasNavLocaleContent,
  parseNavItemsDraft,
  projectNavItemsForEdit,
  serializeNavItemsDraft,
} from '@/lib/navSettingsTranslatable';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

describe('navSettingsTranslatable parse', () => {
  /** 単一言語 string label を主言語マップへ読む */
  it('parseNavItemsDraft reads plain string labels', () => {
    const drafts = parseNavItemsDraft(
      JSON.stringify([{ type: 'link', label: 'ホーム', href: '/' }]),
      'ja',
    );
    assert.equal(drafts.length, 1);
    assert.equal(drafts[0]?.type, 'link');
    if (drafts[0]?.type === 'link') {
      assert.deepEqual(drafts[0].labelMap, { ja: 'ホーム' });
    }
  });

  /** locale マップ label を読む */
  it('parseNavItemsDraft reads locale map labels', () => {
    const drafts = parseNavItemsDraft(
      JSON.stringify([
        {
          type: 'link',
          label: { ja: 'ホーム', en: 'Home' },
          href: '/',
        },
      ]),
      'ja',
    );
    assert.equal(drafts[0]?.type, 'link');
    if (drafts[0]?.type === 'link') {
      assert.deepEqual(drafts[0].labelMap, { ja: 'ホーム', en: 'Home' });
    }
  });
});

describe('navSettingsTranslatable project and apply', () => {
  /** 編集中 locale の表示値を投影する */
  it('projectNavItemsForEdit picks edit locale', () => {
    const drafts = parseNavItemsDraft(
      JSON.stringify([
        {
          type: 'dropdown',
          label: { ja: 'サイト情報', en: 'About' },
          children: [
            {
              type: 'link',
              label: { ja: 'このサイトについて', en: 'About us' },
              href: '/about',
            },
          ],
        },
      ]),
      'ja',
    );
    const en = projectNavItemsForEdit(drafts, 'en');
    assert.equal(en[0]?.type, 'dropdown');
    if (en[0]?.type === 'dropdown') {
      assert.equal(en[0].label, 'About');
      assert.equal(en[0].children[0]?.label, 'About us');
    }
  });

  /** 表示変更は編集中 locale だけ更新し他 locale を残す */
  it('applyNavItemsChange updates only edit locale', () => {
    const drafts = parseNavItemsDraft(
      JSON.stringify([
        {
          type: 'link',
          label: { ja: 'ホーム', en: 'Home' },
          href: '/',
        },
      ]),
      'ja',
    );
    const next = applyNavItemsChange(
      drafts,
      [{ type: 'link', label: 'ホーム改', href: '/home' }],
      'ja',
    );
    assert.equal(next[0]?.type, 'link');
    if (next[0]?.type === 'link') {
      assert.deepEqual(next[0].labelMap, { ja: 'ホーム改', en: 'Home' });
      assert.equal(next[0].href, '/home');
    }
  });

  /** 行削除後も残った行の他 locale label を保持する */
  it('applyNavItemsChange keeps sibling locale maps on remove', () => {
    const drafts = parseNavItemsDraft(
      JSON.stringify([
        {
          type: 'link',
          label: { ja: 'ホーム', en: 'Home' },
          href: '/',
        },
        {
          type: 'link',
          label: { ja: 'お知らせ', en: 'News' },
          href: '/news',
        },
      ]),
      'ja',
    );
    const next = applyNavItemsChange(
      drafts,
      [{ type: 'link', label: 'お知らせ', href: '/news' }],
      'ja',
    );
    assert.equal(next.length, 1);
    assert.equal(next[0]?.type, 'link');
    if (next[0]?.type === 'link') {
      assert.deepEqual(next[0].labelMap, { ja: 'お知らせ', en: 'News' });
    }
  });
});

describe('navSettingsTranslatable serialize', () => {
  /** ON 時は locale マップ Wire を残す */
  it('serializeNavItemsDraft encodes locale maps when enabled', () => {
    const drafts = parseNavItemsDraft(
      JSON.stringify([
        {
          type: 'link',
          label: { ja: 'ホーム', en: 'Home' },
          href: '/',
        },
      ]),
      'ja',
    );
    const json = serializeNavItemsDraft(drafts, true, 'ja');
    assert.deepEqual(JSON.parse(json), [
      {
        type: 'link',
        label: { ja: 'ホーム', en: 'Home' },
        href: '/',
      },
    ]);
  });

  /** OFF でも非主言語が残るマップは JSON のまま */
  it('serializeNavItemsDraft keeps non-primary locales when disabled', () => {
    const drafts = parseNavItemsDraft(
      JSON.stringify([
        {
          type: 'link',
          label: { ja: 'ホーム', en: 'Home' },
          href: '/',
        },
      ]),
      'ja',
    );
    const json = serializeNavItemsDraft(drafts, false, 'ja');
    assert.deepEqual(JSON.parse(json), [
      {
        type: 'link',
        label: { ja: 'ホーム', en: 'Home' },
        href: '/',
      },
    ]);
  });

  /** locale 入力有無の判定 */
  it('hasNavLocaleContent detects filled labels', () => {
    const drafts = parseNavItemsDraft(
      JSON.stringify([
        {
          type: 'link',
          label: { ja: 'ホーム', en: '' },
          href: '/',
        },
      ]),
      'ja',
    );
    assert.equal(hasNavLocaleContent(drafts, 'ja'), true);
    assert.equal(hasNavLocaleContent(drafts, 'en'), false);
  });
});
