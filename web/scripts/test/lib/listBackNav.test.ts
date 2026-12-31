/**
 * 一覧→詳細の戻り — from 正規化
 */
import {
  detailHrefWithListBack,
  LIST_BACK_FROM_QUERY,
  listBackPathname,
  listHrefForBack,
  normalizeListBackFrom,
} from '@/lib/listBackNav';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

describe('lib/listBackNav', () => {
  /** 記事ハブ path と page を許可し、不正を拒否する */
  it('normalizes article hub from with page and rejects unsafe values', () => {
    assert.equal(normalizeListBackFrom('/articles'), '/articles');
    assert.equal(normalizeListBackFrom('/articles?page=2'), '/articles?page=2');
    assert.equal(normalizeListBackFrom('/articles?page=1'), '/articles');
    assert.equal(normalizeListBackFrom('/insights?page=3'), '/insights?page=3');
    assert.equal(normalizeListBackFrom(undefined), null);
    assert.equal(normalizeListBackFrom(''), null);
    assert.equal(normalizeListBackFrom('articles'), null);
    assert.equal(normalizeListBackFrom('/articles/extra'), null);
    assert.equal(normalizeListBackFrom('/../x'), null);
    assert.equal(normalizeListBackFrom('//evil'), null);
    assert.equal(normalizeListBackFrom('/forms/contact'), null);
    assert.equal(
      normalizeListBackFrom('/articles?page=2&evil=1'),
      '/articles?page=2',
    );
  });

  /** ショップは page と q を保持する */
  it('normalizes shop catalog from with page and q', () => {
    assert.equal(normalizeListBackFrom('/shop'), '/shop');
    assert.equal(normalizeListBackFrom('/shop?page=2'), '/shop?page=2');
    assert.equal(normalizeListBackFrom('/shop?q=bag'), '/shop?q=bag');
    assert.equal(
      normalizeListBackFrom('/shop?page=2&q=bag'),
      '/shop?page=2&q=bag',
    );
    assert.equal(normalizeListBackFrom('/shop/cart'), null);
  });

  /** 詳細 URL に from を付ける */
  it('builds detail href with from query', () => {
    assert.equal(
      detailHrefWithListBack('/articles/hello', '/articles?page=2'),
      `/articles/hello?${LIST_BACK_FROM_QUERY}=%2Farticles%3Fpage%3D2`,
    );
    assert.equal(
      detailHrefWithListBack('/shop/products/a', 'bad'),
      '/shop/products/a',
    );
  });

  /** listHrefForBack と pathname */
  it('builds list href for back and extracts pathname', () => {
    assert.equal(listHrefForBack('/articles', 1), '/articles');
    assert.equal(listHrefForBack('/articles', 2), '/articles?page=2');
    assert.equal(listBackPathname('/articles?page=2'), '/articles');
  });
});
