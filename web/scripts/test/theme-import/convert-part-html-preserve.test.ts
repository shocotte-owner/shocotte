import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { convertThemePartHtml } from '../../theme-import/convert-part-html';
import { readThemeImportFixturePath } from '../helpers/theme-import-fixtures';

describe('theme-import/convert-part-html — structure preservation', () => {
  /** list-map は 1 行テンプレ + bind で構造を保持する */
  it('converts list-map with bind keys and preserves markup', () => {
    const html = readThemeImportFixturePath('valid/page.article-list.html');
    const jsx = convertThemePartHtml({
      slug: 'e2e-import',
      partId: 'page.article-list',
      html,
    });

    assert.match(jsx, /\{title}/);
    assert.match(jsx, /key=\{article\.id}/);
    assert.match(
      jsx,
      /formatPublishedDate\(article\.publishedAt, publishedDatePatternsWithDefaults\("YYYY\.MM\.DD", publicI18n\.primaryLocale\), publicI18n\.locale/,
    );
    assert.ok(
      jsx.includes(
        'href={publicHref(articleDetailHref(article.slug, listBackHref), publicI18n)}',
      ),
    );
    assert.match(jsx, /\{article\.title}/);
    assert.match(jsx, /\{article\.excerpt}/);
    assert.match(jsx, /article\.tagLabel/);
    assert.match(jsx, /className="group py-6"/);
  });

  /** html-body は外枠 class を保持し二重 prose-theme を作らない */
  it('converts html-body with outer classes and single dangerouslySetInnerHTML', () => {
    const html = readThemeImportFixturePath('valid/page.article-detail.html');
    const jsx = convertThemePartHtml({
      slug: 'e2e-import',
      partId: 'page.article-detail',
      html,
    });

    assert.match(
      jsx,
      /className="prose-theme max-w-none" dangerouslySetInnerHTML=\{\{ __html: bodyHtml }}/,
    );
    assert.doesNotMatch(
      jsx,
      /className="prose-theme max-w-none">\{bodyHtml \? <div className="prose-theme/,
    );
    assert.equal((jsx.match(/dangerouslySetInnerHTML/g) ?? []).length, 1);
  });

  /** hub-intro は text-muted 付き外枠を保持する */
  it('preserves muted classes on html-body hub-intro', () => {
    const html = readThemeImportFixturePath('valid/page.articles-hub.html');
    const jsx = convertThemePartHtml({
      slug: 'e2e-import',
      partId: 'page.articles-hub',
      html,
    });

    assert.match(
      jsx,
      /className="prose-theme max-w-none text-muted" dangerouslySetInnerHTML=\{\{ __html: introBodyHtml }}/,
    );
    assert.doesNotMatch(
      jsx,
      /<div className="prose-theme max-w-none text-muted">\{/,
    );
  });

  /** site-name はロゴ構造と settings.siteName bind を保持する */
  it('preserves site-name logo markup and siteName bind', () => {
    const html = `<!-- layout.shell.html -->
<div class="theme-corp flex min-h-screen flex-col">
  <header>
    <a data-shocotte-slot="site-name" href="/" class="flex items-center gap-2">
      <span class="flex h-8 w-8 rounded-lg bg-accent">C</span>
      <span data-shocotte-bind="settings.siteName">CorpSite</span>
    </a>
  </header>
  <main data-shocotte-slot="children"></main>
  <footer data-shocotte-slot="footer"></footer>
</div>`;
    const jsx = convertThemePartHtml({
      slug: 'corp',
      partId: 'layout.shell',
      html,
      skipLint: true,
    });

    assert.match(
      jsx,
      /<Link href=\{publicHref\("\/", publicI18n\)} className="flex items-center gap-2">/,
    );
    assert.match(
      jsx,
      /<span className="flex h-8 w-8 rounded-lg bg-accent">C<\/span>/,
    );
    assert.match(jsx, /\{settings\.siteName/);
    assert.doesNotMatch(jsx, />\{siteName}</);
  });

  /** layout.shell の footer は SiteFooter ではなく HTML 構造を保持する */
  it('preserves footer slot markup without SiteFooter', () => {
    const html = readThemeImportFixturePath('valid/layout.shell.html');
    const jsx = convertThemePartHtml({
      slug: 'e2e-import',
      partId: 'layout.shell',
      html,
    });

    assert.doesNotMatch(jsx, /<SiteFooter[\s/>]/);
    assert.match(jsx, /safeSiteFooterDescriptionHtml/);
    assert.match(jsx, /safeSiteFooterCopyrightHtml/);
    assert.match(jsx, /<footer className="border-t border-border py-10">/);
  });
});
