import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { parseFragment, serializeOuter } from 'parse5';

import {
  rewriteCmsRootHref,
  rewriteCmsRootHrefsInTree,
} from '../../theme-import/rewrite-cms-root-href';

describe('theme-import/rewrite-cms-root-href', () => {
  /** スキーム付きは触らない */
  it('leaves http https mailto tel and javascript schemes', () => {
    assert.equal(
      rewriteCmsRootHref('https://example.com/about.html'),
      'https://example.com/about.html',
    );
    assert.equal(
      rewriteCmsRootHref('http://example.com/index.html'),
      'http://example.com/index.html',
    );
    assert.equal(
      rewriteCmsRootHref('mailto:a@example.com'),
      'mailto:a@example.com',
    );
    assert.equal(rewriteCmsRootHref('tel:123'), 'tel:123');
    assert.equal(
      rewriteCmsRootHref('javascript:void(0)'),
      'javascript:void(0)',
    );
  });

  /** # 始まりと / 始まりは触らない */
  it('leaves hash and already-rooted paths', () => {
    assert.equal(rewriteCmsRootHref('#cta'), '#cta');
    assert.equal(rewriteCmsRootHref('/about'), '/about');
    assert.equal(rewriteCmsRootHref('/already.html'), '/already.html');
  });

  /** index とドット相対はトップ */
  it('maps index and dot relatives to the site root', () => {
    assert.equal(rewriteCmsRootHref('index.html'), '/');
    assert.equal(rewriteCmsRootHref('./index.html'), '/');
    assert.equal(rewriteCmsRootHref('.'), '/');
    assert.equal(rewriteCmsRootHref('./'), '/');
    assert.equal(rewriteCmsRootHref('index.html?utm=1'), '/?utm=1');
  });

  /** 最後のセグメントから拡張子を除いて CMS ルートにする */
  it('maps the last path segment of relative pages to a cms root', () => {
    assert.equal(rewriteCmsRootHref('about.html'), '/about');
    assert.equal(rewriteCmsRootHref('./about.html'), '/about');
    assert.equal(rewriteCmsRootHref('../about.html'), '/about');
    assert.equal(rewriteCmsRootHref('./contact'), '/contact');
    assert.equal(rewriteCmsRootHref('contact'), '/contact');
    assert.equal(rewriteCmsRootHref('about.html#team'), '/about#team');
  });

  /** .htm は .html 契約ではないので落とさない */
  it('does not strip a .htm suffix', () => {
    assert.equal(rewriteCmsRootHref('page.htm'), '/page.htm');
  });

  /** src は触らず a / area の href だけ直す */
  it('rewrites a and area href in a tree and leaves img src', () => {
    const fragment = parseFragment(
      '<section><a href="about.html">x</a><img src="about.html" alt=""><area href="./contact" alt=""></section>',
    );
    rewriteCmsRootHrefsInTree(fragment);
    const serialized = fragment.childNodes
      .map((node) => serializeOuter(node))
      .join('');
    assert.match(serialized, /href="\/about"/);
    assert.match(serialized, /href="\/contact"/);
    assert.match(serialized, /src="about.html"/);
  });
});
