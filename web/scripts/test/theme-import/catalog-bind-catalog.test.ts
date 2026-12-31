import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { listThemeBindCatalogEntries } from '../../theme-import/catalog-bind-catalog';
import {
  THEME_BIND_EXPRESSIONS,
  THEME_BIND_HREF_EXPRESSIONS,
  THEME_BIND_SRC_EXPRESSIONS,
  THEME_HTML_BIND_KEYS,
} from '../../theme-import/catalog-binds';
import { serializeThemeCatalog } from '../../theme-import/catalog-serialize';

/**
 * 属性ごとのキー集合を返す
 *
 * @param attr bind 属性
 */
function catalogKeysFor(
  attr:
    'data-shocotte-bind' | 'data-shocotte-bind-href' | 'data-shocotte-bind-src',
): string[] {
  return listThemeBindCatalogEntries()
    .filter((entry) => entry.attr === attr)
    .map((entry) => entry.key)
    .sort();
}

describe('theme-import/catalog-bind-catalog', () => {
  /** 変換器の bind キーがカタログから欠けたら fail */
  it('lists every text bind key from THEME_BIND_EXPRESSIONS', () => {
    assert.deepEqual(
      catalogKeysFor('data-shocotte-bind'),
      Object.keys(THEME_BIND_EXPRESSIONS).sort(),
    );
  });

  /** 変換器の bind-href キーがカタログから欠けたら fail */
  it('lists every href bind key from THEME_BIND_HREF_EXPRESSIONS', () => {
    assert.deepEqual(
      catalogKeysFor('data-shocotte-bind-href'),
      Object.keys(THEME_BIND_HREF_EXPRESSIONS).sort(),
    );
  });

  /** 変換器の bind-src キーがカタログから欠けたら fail */
  it('lists every src bind key from THEME_BIND_SRC_EXPRESSIONS', () => {
    assert.deepEqual(
      catalogKeysFor('data-shocotte-bind-src'),
      Object.keys(THEME_BIND_SRC_EXPRESSIONS).sort(),
    );
  });

  /** HTML bind フラグは THEME_HTML_BIND_KEYS と一致する */
  it('marks html binds from THEME_HTML_BIND_KEYS', () => {
    const htmlKeys = listThemeBindCatalogEntries()
      .filter((entry) => entry.html)
      .map((entry) => entry.key)
      .sort();

    assert.deepEqual(htmlKeys, [...THEME_HTML_BIND_KEYS].sort());
  });

  /** list-map 必須は requiredWhen 付き、任意バッジは空 */
  it('marks list-map required keys and leaves optional taxonomy labels empty', () => {
    const title = listThemeBindCatalogEntries().find(
      (entry) =>
        entry.attr === 'data-shocotte-bind' && entry.key === 'article.title',
    );
    const tagLabel = listThemeBindCatalogEntries().find(
      (entry) =>
        entry.attr === 'data-shocotte-bind' && entry.key === 'article.tagLabel',
    );
    const formLabel = listThemeBindCatalogEntries().find(
      (entry) =>
        entry.attr === 'data-shocotte-bind' && entry.key === 'form.part.label',
    );

    assert.ok(title);
    assert.ok(title.requiredWhen.length > 0);
    assert.ok(tagLabel);
    assert.deepEqual(tagLabel.requiredWhen, []);
    assert.ok(formLabel);
    assert.ok(formLabel.requiredWhen.length > 0);
  });

  /** MCP カタログ JSON に binds を載せる */
  it('serializes binds onto the theme catalog JSON', () => {
    const json = serializeThemeCatalog();
    assert.equal(json.binds.length, listThemeBindCatalogEntries().length);
    assert.ok(
      json.binds.some(
        (entry) =>
          entry.attr === 'data-shocotte-bind' &&
          entry.key === 'article.tagLabel',
      ),
    );
    assert.ok(
      json.binds.some(
        (entry) =>
          entry.attr === 'data-shocotte-bind' &&
          entry.key === 'form.part.label',
      ),
    );
    assert.equal(
      json.binds.some((entry) => entry.key.startsWith('section.')),
      false,
    );
  });
});
