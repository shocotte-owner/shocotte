import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { convertFormPageHtml } from '../../theme-import/convert-form-page-html';
import {
  convertThemePartHtml,
  ThemePartConvertError,
} from '../../theme-import/convert-part-html';
import { readThemeImportFixturePath } from '../helpers/theme-import-fixtures';

describe('theme-import/convert-part-html — valid shell and home', () => {
  /** valid layout.shell は nav list-map と className を含む */
  it('converts layout.shell with slot expansion', () => {
    const html = readThemeImportFixturePath('valid/layout.shell.html');
    const jsx = convertThemePartHtml({
      slug: 'e2e-import',
      partId: 'layout.shell',
      html,
    });

    assert.match(jsx, /className="theme-e2e-import/);
    assert.match(jsx, /<ImportedSiteNav /);
    assert.match(jsx, /className="flex min-w-0 gap-4" items=\{navItems}/);
    assert.match(jsx, /linkClassName=/);
    assert.doesNotMatch(
      jsx,
      /navItems\.filter\(\(item\) => item\.type === "link"\)/,
    );
    assert.doesNotMatch(jsx, /<nav className="flex min-w-0 gap-4">/);
    assert.doesNotMatch(jsx, /<SiteNav[\s>/]/);
    assert.match(jsx, /<SiteUserMenu user=\{session\.user}/);
    assert.match(jsx, /<div className="flex shrink-0 items-center">/);
    assert.match(
      jsx,
      /<span className="flex shrink-0 items-center gap-3 whitespace-nowrap text-sm text-muted">/,
    );
    assert.match(jsx, /\{headerExtras}/);
    assert.match(jsx, /<main>\{children}/);
    assert.match(jsx, /<\/main>/);
    assert.match(jsx, /<Link href=\{publicHref\("\/", publicI18n\)}/);
    assert.match(jsx, /className="flex h-8 w-8 items-center justify-center/);
    assert.match(jsx, /\{settings\.siteName/);
    assert.doesNotMatch(jsx, /<a className="font-bold">\{siteName}<\/a>/);
  });

  /** 内側プレースホルダが空でも SiteUserMenu は残り、pill class は捏造しない */
  it('keeps SiteUserMenu when user-menu has no inner chrome', () => {
    const jsx = convertThemePartHtml({
      slug: 'e2e-import',
      partId: 'layout.shell',
      skipLint: true,
      html: `<div class="theme-e2e-import">
<header>
<div data-shocotte-slot="user-menu" class="flex items-center"></div>
</header>
<main data-shocotte-slot="children"></main>
</div>`,
    });
    assert.match(jsx, /<SiteUserMenu user=\{session\.user}/);
    assert.match(jsx, /className="flex items-center"/);
    assert.doesNotMatch(jsx, /rounded-full/);
  });

  /** valid layout.shell は footer リンク列を二重 map する */
  it('converts layout.shell footer link columns with double map', () => {
    const html = readThemeImportFixturePath('valid/layout.shell.html');
    const jsx = convertThemePartHtml({
      slug: 'e2e-import',
      partId: 'layout.shell',
      html,
    });

    assert.match(jsx, /footerLinkColumns\.map\(\(footerColumn\)/);
    assert.match(jsx, /footerColumn\.links\.map\(\(footerLink\)/);
    assert.match(jsx, /\{footerColumn\.title}/);
    assert.match(jsx, /href=\{publicHref\(footerLink\.href, publicI18n\)}/);
    assert.match(jsx, /\{footerLink\.label}/);
    assert.match(jsx, /key=\{footerColumn\.title}/);
    assert.match(
      jsx,
      /key=\{`\$\{footerColumn\.title}-\$\{footerLink\.href}-\$\{footerLink\.label}`}/,
    );
    assert.match(
      jsx,
      /className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-4"/,
    );
  });

  /** page.home は site-title と articles map を展開する */
  it('converts page.home with expression slots', () => {
    const html = readThemeImportFixturePath('valid/page.home.html');
    const jsx = convertThemePartHtml({
      slug: 'e2e-import',
      partId: 'page.home',
      html,
    });

    assert.match(
      jsx,
      /<h1 className="text-3xl font-bold">\{settings\.siteName/,
    );
    assert.match(jsx, /articles\.data\.map/);
    assert.match(jsx, /<article key=\{article\.id}/);
    assert.ok(
      jsx.includes(
        'href={publicHref(articleDetailHref(article.slug, listBackHref), publicI18n)}',
      ),
    );
  });
});

describe('theme-import/convert-part-html — valid content pages', () => {
  /** page.article-list は page-title と articles map を展開する */
  it('converts page.article-list with expression slots', () => {
    const html = readThemeImportFixturePath('valid/page.article-list.html');
    const jsx = convertThemePartHtml({
      slug: 'e2e-import',
      partId: 'page.article-list',
      html,
    });

    assert.match(jsx, /e2e-import-article-list/);
    assert.match(jsx, /\{title}/);
    assert.match(jsx, /dangerouslySetInnerHTML=\{\{ __html: introBodyHtml }}/);
    assert.match(jsx, /articles\.data\.map/);
    assert.match(
      jsx,
      /formatPublishedDate\(article\.publishedAt, publishedDatePatternsWithDefaults\("YYYY\.MM\.DD", publicI18n\.primaryLocale\), publicI18n\.locale/,
    );
    assert.match(jsx, /className="group py-6"/);
    assert.doesNotMatch(jsx, /<ul className="space-y-3">/);
  });

  /** page.article-detail は article-title と bodyHtml 参照を展開する */
  it('converts page.article-detail with expression slots', () => {
    const html = readThemeImportFixturePath('valid/page.article-detail.html');
    const jsx = convertThemePartHtml({
      slug: 'e2e-import',
      partId: 'page.article-detail',
      html,
    });

    assert.ok(jsx.includes('e2e-import-article-detail'));
    assert.ok(jsx.includes('{article.title}'));
    assert.ok(jsx.includes('bodyHtml'));
    assert.ok(jsx.includes('dangerouslySetInnerHTML'));
  });

  /** page.article-detail の article-back は Link + backHref / backLabel */
  it('converts article-back to Link with backHref and backLabel', () => {
    const html = readThemeImportFixturePath('corp/page.article-detail.html');
    const jsx = convertThemePartHtml({
      slug: 'corp',
      partId: 'page.article-detail',
      html,
    });

    assert.ok(jsx.includes('<Link href={backHref}'));
    assert.ok(jsx.includes('← {backLabel}'));
    assert.doesNotMatch(jsx, /articleDetail\.backToList/);
    assert.doesNotMatch(jsx, /href="\/articles"/);
  });

  /** page.articles-hub は hub スロットと introBodyHtml 参照を展開する */
  it('converts page.articles-hub with expression slots', () => {
    const html = readThemeImportFixturePath('valid/page.articles-hub.html');
    const jsx = convertThemePartHtml({
      slug: 'e2e-import',
      partId: 'page.articles-hub',
      html,
    });

    assert.ok(jsx.includes('e2e-import-articles-hub'));
    assert.ok(jsx.includes('{title}'));
    assert.ok(jsx.includes('introBodyHtml'));
    assert.ok(jsx.includes('articles.data.map'));
  });
});

describe('theme-import/convert-part-html — valid form page', () => {
  /** page.form は form-intro と themed FormView を展開する */
  it('converts page.form with form-view-map and FormView split', () => {
    const html = readThemeImportFixturePath('valid/page.form.html');
    const converted = convertFormPageHtml({
      slug: 'e2e-import',
      html,
    });

    assert.ok(converted.shellJsx.includes('e2e-import-form-page'));
    assert.ok(converted.shellJsx.includes('bodyHtml'));
    assert.match(converted.shellJsx, /<E2eImportFormView form=\{form} \/>/);
    assert.doesNotMatch(converted.shellJsx, /PublicFormView/);
    assert.doesNotMatch(converted.shellJsx, /onSubmit=\{submit}/);
    assert.doesNotMatch(converted.shellJsx, /form\.parts\.map/);
    assert.ok(converted.formViewJsx !== null);
    assert.match(converted.formViewJsx ?? '', /form\.parts\.map/);
    assert.match(converted.formViewJsx ?? '', /PublicFormPartField/);
    assert.match(converted.formViewJsx ?? '', /onSubmit=\{submit}/);
    assert.match(converted.formViewJsx ?? '', /disabled=\{busy}/);
  });

  /** 送信ボタン別表記は ui.common.submit へ写す（emit に製品文言を残さない） */
  it('maps submit button alias 送信する to t(ui.common.submit) in formView', () => {
    const html = readThemeImportFixturePath('corp/page.form.html');
    const converted = convertFormPageHtml({
      slug: 'corp',
      html,
    });

    assert.ok(converted.formViewJsx !== null);
    assert.match(converted.formViewJsx ?? '', /\{t\('ui\.common\.submit'\)}/);
    assert.doesNotMatch(converted.formViewJsx ?? '', /送信/);
  });

  /** page.form の form-title は CMS form.title。直書き見出しは残さない */
  it('converts form-title slot to form.title expression', () => {
    const html = readThemeImportFixturePath('corp/page.form.html');
    const converted = convertFormPageHtml({
      slug: 'corp',
      html,
    });

    assert.match(converted.shellJsx, /\{form\.title}/);
    assert.doesNotMatch(converted.shellJsx, /お問い合わせ/);
  });

  /** page.form に h1 があるとき PublicFormView は見出しを出さない（空 form-view フォールバック） */
  it('omits PublicFormView title when page.form shell already has h1', () => {
    const html = `<!-- page.form.html -->
<div class="mx-auto max-w-2xl px-4 py-12">
  <header class="text-center">
    <h1 data-shocotte-slot="form-title" class="text-3xl font-bold">お問い合わせ</h1>
  </header>
  <div data-shocotte-slot="form-intro" class="prose-theme max-w-none"></div>
  <div data-shocotte-slot="form-view"></div>
</div>`;
    const jsx = convertThemePartHtml({
      slug: 'demo',
      partId: 'page.form',
      html,
      skipLint: true,
    });

    assert.match(jsx, /\{form\.title}/);
    assert.match(jsx, /<PublicFormView form=\{form} showTitle=\{false} \/>/);
  });
});

describe('theme-import/convert-part-html — edges', () => {
  /** 同じ入力は同じ JSX を返す */
  it('is deterministic for identical input', () => {
    const html = readThemeImportFixturePath('valid/layout.shell.html');
    const first = convertThemePartHtml({
      slug: 'e2e-import',
      partId: 'layout.shell',
      html,
    });
    const second = convertThemePartHtml({
      slug: 'e2e-import',
      partId: 'layout.shell',
      html,
    });
    assert.equal(first, second);
  });

  /** inline style は変換前に拒否する */
  it('rejects inline style via linter', () => {
    const html = readThemeImportFixturePath(
      'invalid/inline-style.layout.shell.html',
    );
    assert.throws(
      () =>
        convertThemePartHtml({
          slug: 'e2e-import',
          partId: 'layout.shell',
          html,
        }),
      ThemePartConvertError,
    );
  });

  /** 未知スロットは変換前に拒否する */
  it('rejects unknown slot via linter', () => {
    const html = readThemeImportFixturePath(
      'invalid/unknown-slot.layout.shell.html',
    );
    assert.throws(
      () =>
        convertThemePartHtml({
          slug: 'e2e-import',
          partId: 'layout.shell',
          html,
        }),
      ThemePartConvertError,
    );
  });

  /** トークンメタ要素は JSX に残さない */
  it('strips token-only meta elements from jsx', () => {
    const html = readThemeImportFixturePath('valid/layout.shell.html');
    const jsx = convertThemePartHtml({
      slug: 'e2e-import',
      partId: 'layout.shell',
      html,
    });

    assert.doesNotMatch(jsx, /data-shocotte-token/);
    assert.doesNotMatch(jsx, /data-shocotte-value/);
    assert.doesNotMatch(jsx, /aria-hidden/);
  });

  /** 部品 HTML 内の SVG は kebab-case 属性を React の camelCase に変換する */
  it('converts svg kebab-case attributes to react camelCase', () => {
    const html = `<!-- page.home.html -->
<div>
  <svg class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5">
    <path stroke-linecap="round" stroke-linejoin="round" d="M9 13"></path>
  </svg>
</div>`;
    const jsx = convertThemePartHtml({
      slug: 'e2e-import',
      partId: 'page.home',
      html,
    });

    assert.match(jsx, /strokeWidth="1\.5"/);
    assert.match(jsx, /strokeLinecap="round"/);
    assert.match(jsx, /strokeLinejoin="round"/);
    assert.doesNotMatch(jsx, /stroke-width/);
    assert.doesNotMatch(jsx, /stroke-linecap/);
  });
});
