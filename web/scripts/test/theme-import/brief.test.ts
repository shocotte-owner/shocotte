import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  assertValidThemeGenerationSlug,
  assertValidThemeImportSlug,
  buildPartSampleHtml,
  buildThemeBriefJson,
  buildThemeBriefMarkdown,
} from '../../theme-import/brief';
import { listThemeBindCatalogEntries } from '../../theme-import/catalog-bind-catalog';
import { buildThemeGenerationGuideMarkdown } from '../../theme-mcp/generation-guide';
import { fetchThemeConversionContext } from '../../theme-mcp/handlers';

describe('theme-import/brief — slug validation', () => {
  /** 空 slug はブリーフ生成前に拒否する */
  it('rejects empty slug', () => {
    assert.throws(() => assertValidThemeImportSlug(''), /must not be empty/);
  });

  /** _shared 等の予約 slug は拒否する */
  it('rejects reserved slug', () => {
    assert.throws(() => assertValidThemeImportSlug('_shared'), /reserved/);
  });

  /** 大文字や不正文字の slug は拒否する */
  it('rejects invalid slug characters', () => {
    assert.throws(() => assertValidThemeImportSlug('MyCorp'), /invalid/);
  });

  /** 登録済みテーマ slug は MCP 生成用に拒否する */
  it('rejects registered slug for generation', () => {
    assert.throws(
      () => assertValidThemeGenerationSlug('default'),
      /already registered/i,
    );
    assert.throws(
      () => assertValidThemeGenerationSlug('journal'),
      /already registered/i,
    );
  });
});

describe('theme-import/brief — markdown content', () => {
  /** meta の説明は短い主題、範囲は boolean */
  it('requires short description plus coversMember and coversEc booleans', () => {
    const context = fetchThemeConversionContext('description-fixture');
    const manifest = JSON.parse(context.manifestExample);
    assert.match(manifest.description, /短い主題/);
    assert.equal(manifest.coversMember, false);
    assert.equal(manifest.coversEc, false);
    for (const output of [
      context.briefMarkdown,
      buildThemeGenerationGuideMarkdown(),
    ]) {
      assert.match(output, /短く/);
      assert.match(output, /coversMember/);
      assert.match(output, /coversEc/);
      assert.match(output, /Myページあり/);
      assert.match(output, /ECページあり/);
      assert.match(output, /空欄やサンプルの未置換/);
      assert.match(output, /preview-top\.webp/);
      assert.match(output, /メディア管理には載せません/);
      assert.match(output, /フォルダ選択でも上記ファイル名を受理/);
    }
  });

  /** 任意のマイページ指針を brief と MCP の両経路に載せる */
  it('shares optional account guidance without requiring member parts', () => {
    const brief = buildThemeBriefMarkdown('account-guide-fixture');
    const guide = buildThemeGenerationGuideMarkdown();
    const context = fetchThemeConversionContext('account-guide-fixture');
    for (const output of [brief, guide, context.briefMarkdown]) {
      const section = output
        .split('## マイページのデザイン（任意）')[1]
        ?.split('\n## ')[0];
      assert.ok(section);
      assert.match(section, /page\.member-account\.html/);
      assert.match(section, /横にはみ出さない/);
      assert.match(section, /<div data-shocotte-slot="form-view"><\/div>/);
      assert.match(section, /設定・モジュールの状態/);
      assert.match(section, /重複して作成しない/);
      assert.match(section, /製品既定のマイページ/);
      assert.match(section, /全 5 種類揃える必要はありません/);
    }
    const sample = buildPartSampleHtml(
      'account-guide-fixture',
      'page.member-account',
    );
    assert.doesNotMatch(sample, /<form[\s>]|href="\/shop\//);
    assert.equal(context.briefMarkdown, brief);
  });

  /** Markdown に slug・部品・スロット・サンプル HTML が含まれる */
  it('includes slug and slots in markdown brief', () => {
    const markdown = buildThemeBriefMarkdown('my-corp');
    assert.match(markdown, /`my-corp`/);
    assert.match(markdown, /layout\.shell/);
    assert.match(markdown, /page\.home/);
    assert.match(markdown, /page\.article-list/);
    assert.match(markdown, /page\.article-detail/);
    assert.match(markdown, /page\.static/);
    assert.match(markdown, /page\.articles-hub/);
    assert.match(markdown, /page\.form/);
    assert.match(markdown, /page\.top/);
    assert.match(markdown, /data-shocotte-slot="children"/);
    assert.match(markdown, /theme-my-corp/);
    assert.match(markdown, /theme-default/);
    assert.match(markdown, /theme\.import\.meta\.json/);
    assert.match(markdown, /禁止/);
    assert.match(markdown, /data-shocotte-token="accent"/);
    assert.match(markdown, /data-shocotte-token="font-sans"/);
    assert.match(markdown, /公開サイトと同じ Tailwind/);
    assert.doesNotMatch(markdown, /Tailwind v\d/);
    assert.doesNotMatch(markdown, /cdn\.tailwindcss/i);
    assert.doesNotMatch(markdown, /play\.tailwindcss/i);
    assert.match(markdown, /1 要素 = 1 つの `type: html` 行/);
    assert.match(markdown, /相対 `href`/);
    assert.match(markdown, /インライン SVG/);
    assert.match(markdown, /aria-\[current=page]:/);
    assert.match(markdown, /pagination/);
    assert.match(markdown, /PublicPagination/);
    assert.match(markdown, /aria-current="page"/);
    assert.match(markdown, /書かなければ色は変わりません/);
  });

  /** ブリーフ bind 表は変換器カタログの全キーを含む */
  it('includes every CMS bind key from the converter catalog', () => {
    const markdown = buildThemeBriefMarkdown('my-corp');
    for (const entry of listThemeBindCatalogEntries()) {
      assert.ok(
        markdown.includes(`\`${entry.key}\``),
        `brief missing bind key ${entry.attr}="${entry.key}"`,
      );
    }
    assert.match(markdown, /form\.part\.label/);
    assert.match(markdown, /article\.tagLabel/);
  });
});

describe('theme-import/brief — json samples', () => {
  /** JSON に catalog と sampleHtml が含まれる */
  it('serializes json brief with catalog and samples', () => {
    const json = buildThemeBriefJson('my-corp');
    assert.equal(json.slug, 'my-corp');
    assert.equal(json.catalog.parts.length, 20);
    const layoutConstraints = json.catalog.parts.find(
      (part) => part.id === 'layout.shell',
    )?.htmlConstraints;
    assert.ok(
      layoutConstraints?.some((text) => text.includes('theme-my-corp')),
    );
    assert.match(json.sampleHtml['layout.shell'], /theme-my-corp/);
    assert.match(
      json.sampleHtml['layout.shell'],
      /data-shocotte-slot="breadcrumb"/,
    );
    assert.match(
      json.sampleHtml['page.home'],
      /data-shocotte-top-section="html"/,
    );
    assert.match(
      json.sampleHtml['page.home'],
      /data-shocotte-slot="top-html-body"/,
    );
    assert.doesNotMatch(
      json.sampleHtml['page.home'],
      /data-shocotte-top-section="hero"/,
    );
    assert.doesNotMatch(json.sampleHtml['page.home'], /<h1[^>]*>見出し<\/h1>/);
    assert.match(
      json.sampleHtml['page.article-list'],
      /data-shocotte-bind="article.title"/,
    );
    assert.match(
      json.sampleHtml['page.home'],
      /data-shocotte-bind-href="article.slug"/,
    );
    assert.match(json.sampleHtml['page.article-detail'], /article-title/);
    assert.match(json.sampleHtml['page.article-detail'], /article-back/);
    assert.match(json.sampleHtml['page.static'], /static-title/);
    assert.match(json.sampleHtml['page.static'], /static-eyebrow/);
    assert.match(json.sampleHtml['page.static'], /static-cta/);
    assert.match(json.sampleHtml['page.articles-hub'], /hub-title/);
    assert.match(json.sampleHtml['page.articles-hub'], /hub-eyebrow/);
    assert.match(json.sampleHtml['page.form'], /form-intro/);
    assert.match(json.sampleHtml['page.form'], /form-eyebrow/);
    assert.match(json.sampleHtml['page.top'], /data-shocotte-top-mode="page"/);
  });

  /** page.article-list サンプルは Page スロット（title/lead i18n-key なし） */
  it('uses page-title and page-intro slots in article-list sample', () => {
    const json = buildThemeBriefJson('my-corp');
    assert.match(
      json.sampleHtml['page.article-list'],
      /data-shocotte-slot="page-title"/,
    );
    assert.match(
      json.sampleHtml['page.article-list'],
      /data-shocotte-slot="page-intro"/,
    );
    assert.match(
      json.sampleHtml['page.article-list'],
      /data-shocotte-slot="page-eyebrow"/,
    );
    assert.match(
      json.sampleHtml['page.article-list'],
      /data-shocotte-slot="pagination"/,
    );
    assert.doesNotMatch(
      json.sampleHtml['page.article-list'],
      /articleList\.title/,
    );
    assert.doesNotMatch(
      json.sampleHtml['page.article-list'],
      /articleList\.badge/,
    );
  });
});

describe('theme-import/brief — Google fonts', () => {
  /** font-sans は stylesheet で読み、next/font は書かない。載せられない指定は警告 */
  it('tells authors Google fonts load without next/font', () => {
    const markdown = buildThemeBriefMarkdown('my-corp');
    assert.match(markdown, /太さ/);
    assert.match(markdown, /警告/);
    assert.match(markdown, /layout に next\/font は書きません/);
  });
});

describe('theme-import/brief — member pages', () => {
  /** Markdown に任意の会員部品契約を書く */
  it('mentions optional member parts in markdown brief', () => {
    const markdown = buildThemeBriefMarkdown('my-corp');
    assert.match(markdown, /page\.member-login/);
    assert.match(markdown, /全 5 必須ではない/);
  });

  /** 会員部品サンプルは空の form-view だけで form-part-row を使わない */
  it('serializes member page samples with empty form-view', () => {
    const json = buildThemeBriefJson('my-corp');
    assert.match(
      json.sampleHtml['page.member-login'],
      /data-shocotte-slot="form-view"/,
    );
    assert.doesNotMatch(json.sampleHtml['page.member-login'], /form-part-row/);
    assert.match(json.sampleHtml['page.member-account'], /マイページ/);
  });
});

describe('theme-import/brief — EC pages', () => {
  /** Markdown に任意の EC 部品契約を書く */
  it('mentions optional ec parts in markdown brief', () => {
    const markdown = buildThemeBriefMarkdown('my-corp');
    assert.match(markdown, /page\.ec-\*/);
    assert.match(markdown, /ec-cart-view/);
    assert.match(markdown, /product\.name/);
    assert.match(markdown, /hideChrome/);
    assert.match(markdown, /部品 HTML に作り込む/);
  });

  /** EC 部品サンプルに view / products スロットがある */
  it('serializes ec page samples with view and products slots', () => {
    const json = buildThemeBriefJson('my-corp');
    assert.match(
      json.sampleHtml['page.ec-cart'],
      /data-shocotte-slot="ec-cart-view"/,
    );
    assert.match(json.sampleHtml['page.ec-cart'], /← ショップへ戻る/);
    assert.match(json.sampleHtml['page.ec-cart'], /py-16/);
    assert.match(json.sampleHtml['page.ec-product-list'], /product\.name/);
    assert.match(
      json.sampleHtml['page.ec-product-list'],
      /data-shocotte-slot="pagination"/,
    );
  });
});

describe('theme-import/brief — page.home sample', () => {
  /** page.home の brief は枠外への穴埋めを禁止する */
  it('forbids filling page.home visuals outside the html frame', () => {
    const json = buildThemeBriefJson('my-corp');
    assert.match(
      buildThemeBriefMarkdown('my-corp'),
      /運用者が書く塊は html 枠の内側/,
    );
    assert.match(
      buildThemeBriefMarkdown('my-corp'),
      /空の穴埋めとして同じ見た目を枠外に置かない/,
    );
    assert.match(
      json.sampleHtml['page.home'],
      /枠の外にヒーローやカードを置かない/,
    );
  });

  /** page.home の brief は管理 HTML を契約ファイルと分けて CSS 材料にすると書く */
  it('tells authors reflect writes admin html beside the theme contract', () => {
    const markdown = buildThemeBriefMarkdown('my-corp');
    assert.match(markdown, /cms-html-source\.ts/);
    assert.match(markdown, /cms-live-top-source\.ts/);
    assert.match(markdown, /cms-html-source\.ts は書き換えない/);
    assert.doesNotMatch(markdown, /公開 CSS に載らない/);
    assert.doesNotMatch(markdown, /中身は空でよい/);
    assert.doesNotMatch(markdown, /静的クローム/);
  });

  /** layout.shell サンプルは theme-{slug} を含む */
  it('builds layout.shell sample with theme scope class', () => {
    const html = buildPartSampleHtml('journal-dark', 'layout.shell');
    assert.match(html, /theme-journal-dark/);
    assert.match(html, /data-shocotte-slot="user-menu"/);
  });
});
