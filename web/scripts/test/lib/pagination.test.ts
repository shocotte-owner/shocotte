/**
 * 公開一覧向けページ送り — リンク写像とクエリ契約
 */
import {
  formatPaginationLabel,
  mapPaginatorLinksToListPath,
  pageFromPaginationUrl,
  withPageQuery,
} from '@/lib/pagination';
import type { PaginationLink } from '@/lib/types';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

const t = (key: string): string => key;

describe('withPageQuery', () => {
  /** 1 ページ目は page クエリを付けない */
  it('omits page query for page 1', () => {
    assert.equal(withPageQuery('/articles', 1), '/articles');
    assert.equal(withPageQuery('/articles?page=3', 1), '/articles');
  });

  /** 2 ページ目以降は ?page=N */
  it('appends page query for page 2 and above', () => {
    assert.equal(withPageQuery('/articles', 2), '/articles?page=2');
    assert.equal(withPageQuery('/insights', 5), '/insights?page=5');
  });

  /** 既存の別クエリは残す */
  it('preserves unrelated query params', () => {
    assert.equal(
      withPageQuery('/articles?from=list', 2),
      '/articles?from=list&page=2',
    );
  });
});

describe('pageFromPaginationUrl', () => {
  /** API 絶対 URL から page を取る（サーバでも window 不要） */
  it('reads page from absolute API urls without window', () => {
    assert.equal(
      pageFromPaginationUrl(
        'http://core.test/api/public/resolve/articles?page=3',
      ),
      3,
    );
    assert.equal(
      pageFromPaginationUrl('http://core.test/api/public/resolve/articles'),
      1,
    );
  });

  /** url 無し・不正 page は null（リンクを出さない） */
  it('returns null for missing url or invalid page', () => {
    assert.equal(pageFromPaginationUrl(null), null);
    assert.equal(pageFromPaginationUrl('http://x.test/?page=0'), null);
    assert.equal(pageFromPaginationUrl('http://x.test/?page=-1'), null);
    assert.equal(pageFromPaginationUrl('http://x.test/?page=abc'), null);
  });
});

describe('mapPaginatorLinksToListPath', () => {
  /** API url を公開 path に付け替える。1 ページ目はクエリ無し */
  it('rewrites Laravel link urls onto the public list path', () => {
    const links: PaginationLink[] = [
      { url: null, label: '&laquo; Previous', active: false },
      {
        url: 'http://core.test/api/public/resolve/articles',
        label: '1',
        active: true,
      },
      {
        url: 'http://core.test/api/public/resolve/articles?page=2',
        label: '2',
        active: false,
      },
      {
        url: 'http://core.test/api/public/resolve/articles?page=2',
        label: 'Next &raquo;',
        active: false,
      },
    ];

    assert.deepEqual(mapPaginatorLinksToListPath('/articles', links), [
      { href: null, label: '&laquo; Previous', active: false },
      { href: '/articles', label: '1', active: true },
      { href: '/articles?page=2', label: '2', active: false },
      { href: '/articles?page=2', label: 'Next &raquo;', active: false },
    ]);
  });

  /** ハブ path でも API の resolve path を公開に載せない */
  it('does not keep API resolve paths on hub listPath', () => {
    const links: PaginationLink[] = [
      {
        url: 'http://core.test/api/public/resolve/news?page=2',
        label: '2',
        active: false,
      },
    ];

    assert.deepEqual(mapPaginatorLinksToListPath('/news', links), [
      { href: '/news?page=2', label: '2', active: false },
    ]);
  });
});

describe('formatPaginationLabel', () => {
  /** Previous / Next は翻訳キーへ */
  it('maps previous and next labels to ui.pagination keys', () => {
    assert.equal(
      formatPaginationLabel('&laquo; Previous', t),
      'ui.pagination.previous',
    );
    assert.equal(formatPaginationLabel('前へ', t), 'ui.pagination.previous');
    assert.equal(
      formatPaginationLabel('Next &raquo;', t),
      'ui.pagination.next',
    );
    assert.equal(formatPaginationLabel('次へ', t), 'ui.pagination.next');
  });

  /** 番号ラベルはそのまま */
  it('keeps numeric labels as-is', () => {
    assert.equal(formatPaginationLabel('3', t), '3');
  });
});
