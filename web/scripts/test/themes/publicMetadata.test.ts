import type { PublicI18nPayload } from '@/lib/publicI18nTypes';
import type { SiteSettings } from '@/lib/settings';
import type { TopPageProps } from '@/themes/_shared/contracts';
import { metadataFromTopPage } from '@/themes/_shared/metadata/publicMetadata';
import type { Metadata } from 'next';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

const settings: SiteSettings = { siteName: 'Demo Site' };

const EN_VISITOR: PublicI18nPayload = {
  locale: 'en',
  i18nEnabled: true,
  primaryLocale: 'ja',
  fallbackLocale: 'ja',
  availableLocales: [
    { code: 'ja', label: '日本語' },
    { code: 'en', label: 'English' },
  ],
};

/**
 * 最小限のトップページ props を作る
 */
function topProps(overrides: Partial<TopPageProps> = {}): TopPageProps {
  return {
    mode: 'sections',
    siteName: 'Demo Site',
    sections: [],
    ...overrides,
  };
}

/**
 * Open Graph のページタイトル（サイト名を含まない部分）
 */
function openGraphPageTitle(metadata: Metadata): string {
  const title = metadata.openGraph?.title;

  return typeof title === 'string' ? title : '';
}

describe('metadataFromTopPage — top SEO title and description priority', () => {
  /** トップ専用の検索用タイトルを使う */
  it('prefers top meta title over site name', () => {
    const metadata = metadataFromTopPage(
      topProps({ metaTitle: '検索用タイトル' }),
      settings,
    );

    assert.equal(openGraphPageTitle(metadata), '検索用タイトル');
    assert.equal(metadata.title, '検索用タイトル | Demo Site');
  });

  /** 検索用タイトルが空のときはサイト名を使う */
  it('uses site name when meta title is empty', () => {
    const metadata = metadataFromTopPage(topProps(), settings);

    assert.equal(openGraphPageTitle(metadata), 'Demo Site');
    assert.equal(metadata.title, 'Demo Site | Demo Site');
  });

  /** トップ専用の検索用説明を使う */
  it('prefers top meta description over fallbacks', () => {
    const metadata = metadataFromTopPage(
      topProps({
        siteDescription: 'サイト説明',
        metaDescription: '検索用説明',
        sections: [
          {
            id: 'html-1',
            type: 'html',
            bodyHtml: '<p>ヒーロー本文</p>',
          },
        ],
      }),
      settings,
    );

    assert.equal(metadata.description, '検索用説明');
  });

  /** 検索用説明が空でサイト説明があるときは HTML 本文を使わない */
  it('uses site description when meta description empty and skips html', () => {
    const metadata = metadataFromTopPage(
      topProps({
        siteDescription: 'サイト説明',
        sections: [
          {
            id: 'html-1',
            type: 'html',
            bodyHtml: '<p>ヒーロー本文</p>',
          },
        ],
      }),
      settings,
    );

    assert.equal(metadata.description, 'サイト説明');
  });

  /** サイト説明が空のときは先頭 HTML セクションの本文を使う */
  it('falls back to html when site description is empty', () => {
    const metadata = metadataFromTopPage(
      topProps({
        sections: [
          {
            id: 'html-1',
            type: 'html',
            bodyHtml: '<p>ヒーロー本文</p>',
          },
        ],
      }),
      settings,
    );

    assert.equal(metadata.description, 'ヒーロー本文');
  });

  /** HTML も空のときは先頭記事の抜粋を使う */
  it('falls back to first article excerpt', () => {
    const metadata = metadataFromTopPage(
      topProps({
        articles: {
          data: [
            {
              id: 1,
              title: '記事',
              slug: 'post',
              excerpt: '記事抜粋',
              visibility: 'public',
              publishedAt: '2026-01-01T00:00:00Z',
              categoryLabel: '',
              tagLabel: '',
            },
          ],
          currentPage: 1,
          lastPage: 1,
          total: 1,
          links: [],
        },
      }),
      settings,
    );

    assert.equal(metadata.description, '記事抜粋');
  });
});

describe('metadataFromTopPage — metadata shape', () => {
  /** タイトルは「ページ名 | サイト名」の形式を保つ */
  it('builds title as page name and site name', () => {
    const metadata = metadataFromTopPage(
      topProps({ metaTitle: '検索用タイトル' }),
      settings,
    );

    assert.equal(metadata.title, '検索用タイトル | Demo Site');
    assert.equal(metadata.description, undefined);
  });

  /** i18n OFF 時は hreflang を出さない */
  it('omits hreflang when i18n is disabled', () => {
    const metadata = metadataFromTopPage(topProps(), settings);

    assert.deepEqual(metadata.alternates, { canonical: '/' });
  });

  /** en 訪問者は canonical と hreflang を locale 展開する */
  it('localizes canonical and hreflang for a non-primary visitor', () => {
    const metadata = metadataFromTopPage(topProps(), settings, EN_VISITOR);
    const alternates = metadata.alternates as
      { canonical?: string; languages?: Record<string, string> } | undefined;

    assert.equal(alternates?.canonical, '/en');
    assert.equal(alternates?.languages?.ja, '/');
    assert.equal(alternates?.languages?.en, '/en');
    assert.equal(alternates?.languages?.['x-default'], '/');
  });

  /** description と Open Graph の各フィールドを出力する */
  it('includes description and open graph fields', () => {
    const metadata = metadataFromTopPage(
      topProps({
        metaTitle: '検索用タイトル',
        metaDescription: '検索用説明',
      }),
      settings,
    );

    assert.equal(metadata.description, '検索用説明');
    assert.equal(metadata.openGraph?.title, '検索用タイトル');
    assert.equal(metadata.openGraph?.description, '検索用説明');
    assert.equal(
      (metadata.openGraph as { type?: string } | undefined)?.type,
      'website',
    );
  });
});
