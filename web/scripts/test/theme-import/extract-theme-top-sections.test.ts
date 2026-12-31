import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  extractThemeTopSections,
  type ExtractedThemeHtmlBody,
} from '../../theme-import/extract-theme-top-sections';

/**
 * articles 枠 HTML
 */
function articlesFrameHtml(): string {
  return `<section data-shocotte-top-section="articles">
  <div data-shocotte-slot="articles">list</div>
</section>`;
}

/**
 * 枠つき page.home。inner が top-html-body の中身
 *
 * @param options 内側 HTML と枠の出し方
 */
function pageHomeHtml(options: {
  htmlInner: string;
  articles?: boolean;
  articlesFirst?: boolean;
}): string {
  const showArticles = options.articles !== false;
  const htmlFrame = `<div data-shocotte-top-section="html">
    <div data-shocotte-slot="top-html-body">${options.htmlInner}</div>
  </div>`;
  const articles = showArticles ? articlesFrameHtml() : '';
  if (options.articlesFirst === true) {
    return `<div class="space-y-8">${articles}${htmlFrame}</div>`;
  }

  return `<div class="space-y-8">${htmlFrame}${articles}</div>`;
}

/**
 * テスト用: 抽出 bodyHtml の主言語（ja）文字列を読む
 *
 * @param bodyHtml 抽出 bodyHtml
 */
function expectPrimaryLocaleBodyHtml(bodyHtml: ExtractedThemeHtmlBody): string {
  const html = bodyHtml.ja;
  if (html === undefined) {
    throw new Error('expected ja bodyHtml in extract fixture test');
  }

  return html;
}

/**
 * html 行だけ取り出す
 *
 * @param html page.home
 */
function htmlBodies(html: string): string[] {
  return extractThemeTopSections(html)
    .filter((section) => section.type === 'html')
    .map((section) => expectPrimaryLocaleBodyHtml(section.bodyHtml));
}

describe('theme-import/extract-theme-top-sections split', () => {
  /** 枠が無ければ TOP を捏造しない */
  it('returns empty when page.home has no top-section frames', () => {
    const sections = extractThemeTopSections(
      '<section class="hero"><h1>未来</h1></section>',
    );
    assert.deepEqual(sections, []);
  });

  /** 直下 section が 2 つなら html 行は 2。マージしたら fail */
  it('emits one html row per direct section and keeps the outer tag', () => {
    const sections = extractThemeTopSections(
      pageHomeHtml({
        htmlInner: `<section class="py-16 bg-slate-900">hero</section>
<section class="grid gap-4">stats</section>`,
      }),
    );
    const bodies = sections.filter((section) => section.type === 'html');
    assert.equal(bodies.length, 2);
    assert.equal(bodies[0]?.id, 'imported-html-1');
    assert.match(
      expectPrimaryLocaleBodyHtml(bodies[0]?.bodyHtml ?? ''),
      /^<section class="py-16 bg-slate-900">/,
    );
    assert.match(
      expectPrimaryLocaleBodyHtml(bodies[1]?.bodyHtml ?? ''),
      /^<section class="grid gap-4">/,
    );
    assert.equal(
      sections.some((section) => section.type === 'articles'),
      true,
    );
  });

  /** ネスト section では行を増やさない */
  it('does not split nested sections into extra html rows', () => {
    const bodies = htmlBodies(
      pageHomeHtml({
        htmlInner:
          '<section class="outer"><section class="inner">n</section></section>',
      }),
    );
    assert.equal(bodies.length, 1);
    assert.match(bodies[0] ?? '', /class="outer"/);
    assert.match(bodies[0] ?? '', /class="inner"/);
  });

  /** section 無しの塊は html 1 行 */
  it('keeps a slot without direct sections as a single html row', () => {
    const bodies = htmlBodies(
      pageHomeHtml({
        htmlInner: '<div class="hero"><h1>見出し</h1><p>リード</p></div>',
      }),
    );
    assert.equal(bodies.length, 1);
    assert.match(bodies[0] ?? '', /class="hero"/);
    assert.match(bodies[0] ?? '', /見出し/);
  });

  /** 直下の非 section 連続は 1 行、section は独立 */
  it('groups consecutive non-section siblings and splits on section', () => {
    const bodies = htmlBodies(
      pageHomeHtml({
        htmlInner: `<p>リード</p><div class="note">注</div>
<section class="cta">申込</section>
<div class="after">後</div>`,
      }),
    );
    assert.equal(bodies.length, 3);
    assert.match(bodies[0] ?? '', /リード/);
    assert.match(bodies[0] ?? '', /note/);
    assert.match(bodies[1] ?? '', /^<section class="cta">/);
    assert.match(bodies[2] ?? '', /after/);
  });

  /** articles 枠なしなら articles 行を出さない */
  it('omits articles when the articles frame is absent', () => {
    const sections = extractThemeTopSections(
      pageHomeHtml({
        htmlInner: '<section class="only">x</section>',
        articles: false,
      }),
    );
    assert.equal(
      sections.some((section) => section.type === 'articles'),
      false,
    );
    assert.equal(sections.length, 1);
  });
});

describe('theme-import/extract-theme-top-sections frames', () => {
  /** 兄弟順が html より先なら articles が先頭 */
  it('places articles where the articles frame sits among siblings', () => {
    const sections = extractThemeTopSections(
      pageHomeHtml({
        htmlInner: '<section>html</section>',
        articlesFirst: true,
      }),
    );
    assert.deepEqual(
      sections.map((section) => section.type),
      ['articles', 'html'],
    );
    assert.equal(sections[0]?.id, 'imported-articles-1');
  });

  /** 空の html 枠は html 行を出さず articles だけ */
  it('skips empty html slots rather than writing empty bodyHtml', () => {
    const sections = extractThemeTopSections(
      pageHomeHtml({ htmlInner: '  \n  ' }),
    );
    assert.deepEqual(
      sections.map((section) => section.type),
      ['articles'],
    );
  });

  /** 未知枠は hero 行にしない */
  it('does not emit unknown frame types such as hero', () => {
    const html = `<div data-shocotte-top-section="hero"><p>hero</p></div>
${pageHomeHtml({ htmlInner: '<div>x</div>', articles: false })}`;
    const sections = extractThemeTopSections(html);
    assert.doesNotMatch(JSON.stringify(sections), /"type":"hero"/);
    assert.deepEqual(
      sections.map((section) => section.type),
      ['html'],
    );
  });

  /** 枠内に焼いた top-section 印は兄弟行にしない */
  it('does not treat nested top-section markers inside a slot as frames', () => {
    const sections = extractThemeTopSections(
      pageHomeHtml({
        htmlInner:
          '<section><div data-shocotte-top-section="articles">内側</div></section>',
        articles: false,
      }),
    );
    assert.equal(sections.length, 1);
    assert.equal(sections[0]?.type, 'html');
    if (sections[0]?.type === 'html') {
      assert.match(expectPrimaryLocaleBodyHtml(sections[0].bodyHtml), /内側/);
    }
  });

  /** 相対 href は CMS ルート。https と mailto と # と / は触らない */
  it('rewrites relative hrefs in html rows and leaves rooted and scheme hrefs', () => {
    const [body] = htmlBodies(
      pageHomeHtml({
        htmlInner: `<section>
  <a href="about.html">会社</a>
  <a href="./contact">問合</a>
  <a href="https://example.com/about.html">外</a>
  <a href="mailto:a@example.com">メール</a>
  <a href="#cta">頁内</a>
  <a href="/already">既存</a>
  <img src="about.html" alt="">
</section>`,
      }),
    );
    const html = body ?? '';
    assert.match(html, /href="\/about"/);
    assert.match(html, /href="\/contact"/);
    assert.match(html, /href="https:\/\/example.com\/about.html"/);
    assert.match(html, /href="mailto:a@example.com"/);
    assert.match(html, /href="#cta"/);
    assert.match(html, /href="\/already"/);
    assert.match(html, /src="about.html"/);
  });

  /** id にテーマ固有語を焼かない */
  it('does not bake theme-specific words into section ids', () => {
    const sections = extractThemeTopSections(
      pageHomeHtml({
        htmlInner:
          '<section id="hero">h</section><section id="stats">s</section>',
      }),
    );
    for (const section of sections) {
      assert.doesNotMatch(section.id, /hero|stats|corp/i);
    }
  });

  /** 抽出 bodyHtml は ja locale マップになる */
  it('wraps extracted html in primary locale map for translatable TOP storage', () => {
    const sections = extractThemeTopSections(
      pageHomeHtml({
        htmlInner: '<section class="hero">hero</section>',
        articles: false,
      }),
    );
    const htmlRow = sections.find((section) => section.type === 'html');
    assert.deepEqual(htmlRow?.bodyHtml, {
      ja: '<section class="hero">hero</section>',
    });
  });
});
