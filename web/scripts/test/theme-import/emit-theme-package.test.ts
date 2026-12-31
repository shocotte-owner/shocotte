import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it } from 'node:test';

import { parseThemeImportManifestJson } from '@/lib/themeImportManifest';
import {
  buildTokensCss,
  emitThemePackage,
} from '../../theme-import/emit-theme-package';
import { extractThemeTokenOverrides } from '../../theme-import/extract-theme-tokens';
import {
  buildConvertedPartsFromFixtureDir,
  readThemeImportFixture,
} from '../helpers/theme-import-fixtures';
import { assertCorpLayoutAndArticleList } from './emit-theme-package-corp-assertions';

const E2E_IMPORT_SLUG = 'e2e-import';
const CORP_SLUG = 'corp';

/** emit 結果の index / tokens を検証する */
function assertEmittedIndexAndTokens(
  themeDir: string,
  slug: string,
  exportPrefix: string,
  accentHex: string,
): void {
  const indexSource = readFileSync(join(themeDir, 'index.ts'), 'utf8');
  assert.match(indexSource, new RegExp(`slug: ['"]${slug}['"]`));
  assert.match(indexSource, new RegExp(`${exportPrefix}Layout`));
  assert.match(indexSource, new RegExp(`home: ${exportPrefix}HomePage`));
  assert.match(
    indexSource,
    new RegExp(`articleList: ${exportPrefix}ArticleListPage`),
  );
  assert.match(
    indexSource,
    new RegExp(`articleDetail: ${exportPrefix}ArticleDetailPage`),
  );
  assert.match(
    indexSource,
    new RegExp(`staticPage: ${exportPrefix}StaticPage`),
  );
  assert.match(
    indexSource,
    new RegExp(`articlesHub: ${exportPrefix}ArticlesHubPage`),
  );
  assert.match(indexSource, new RegExp(`formPage: ${exportPrefix}FormPage`));
  assert.match(indexSource, new RegExp(`topPage: ${exportPrefix}TopPage`));

  const tokens = readFileSync(join(themeDir, 'tokens.css'), 'utf8');
  assert.match(tokens, new RegExp(`\\.theme-${slug.replace(/-/g, '\\-')}`));
  assert.doesNotMatch(tokens, /\.theme-default/);
  assert.match(tokens, new RegExp(`--shocotte-accent:\\s*${accentHex}`));
}

/** async ページ emit の sanitizeHtml ラッパーを検証する */
function assertAsyncPageSources(themeDir: string, exportPrefix: string): void {
  const articleDetailSource = readFileSync(
    join(themeDir, 'pages/ArticleDetailPage.tsx'),
    'utf8',
  );
  assert.match(
    articleDetailSource,
    new RegExp(`export async function ${exportPrefix}ArticleDetailPage`),
  );
  assert.match(articleDetailSource, /const bodyHtml = article\.body/);

  const staticSource = readFileSync(
    join(themeDir, 'pages/StaticPage.tsx'),
    'utf8',
  );
  assert.match(
    staticSource,
    new RegExp(`export async function ${exportPrefix}StaticPage`),
  );
  assert.match(staticSource, /const bodyHtml = page\.body/);

  const articlesHubSource = readFileSync(
    join(themeDir, 'pages/ArticlesHubPage.tsx'),
    'utf8',
  );
  assert.match(
    articlesHubSource,
    new RegExp(`export async function ${exportPrefix}ArticlesHubPage`),
  );
  assert.match(articlesHubSource, /const introBodyHtml = introHtml/);
  assert.doesNotMatch(articlesHubSource, /import Link from 'next\/link'/);

  const formSource = readFileSync(join(themeDir, 'pages/FormPage.tsx'), 'utf8');
  assert.match(
    formSource,
    new RegExp(`export async function ${exportPrefix}FormPage`),
  );
  assert.match(formSource, /const bodyHtml = form\.body/);
  assert.match(formSource, new RegExp(`${exportPrefix}FormView form=\\{form}`));

  const formViewSource = readFileSync(
    join(themeDir, 'pages/FormView.tsx'),
    'utf8',
  );
  assert.match(
    formViewSource,
    new RegExp(`export function ${exportPrefix}FormView`),
  );
  assert.match(formViewSource, /usePublicForm/);
  assert.match(formViewSource, /form\.parts\.map/);
  assert.match(formViewSource, /PublicFormPartField/);
  assert.match(formViewSource, /hideLabel/);
  if (/\{t\(['"]/.test(formViewSource)) {
    assert.match(formViewSource, /usePublicI18n/);
  }
  assert.doesNotMatch(formSource, /PublicFormView/);

  const topSource = readFileSync(join(themeDir, 'pages/TopPage.tsx'), 'utf8');
  assert.match(
    topSource,
    new RegExp(`export async function ${exportPrefix}TopPage`),
  );
  assert.doesNotMatch(topSource, /from 'ts-pattern'/);
  assert.doesNotMatch(topSource, /match\(/);
  assert.doesNotMatch(topSource, new RegExp(`${exportPrefix}TopPagePageMode`));
  assert.doesNotMatch(
    topSource,
    new RegExp(`${exportPrefix}TopPageArticleMode`),
  );
  assert.match(topSource, /sections=\{props\.sections}/);
  assert.match(topSource, new RegExp(`${exportPrefix}HomePage`));
}

describe('theme-import/emit-theme-package — emit', () => {
  /** emit 後に必須ファイルが揃う */
  it('writes layout index and tokens without raw html', () => {
    const outputRoot = mkdtempSync(join(tmpdir(), 'shocotte-theme-emit-'));

    try {
      const layoutHtml = readThemeImportFixture('valid', 'layout.shell.html');
      const written = emitThemePackage({
        slug: E2E_IMPORT_SLUG,
        outputRoot,
        convertedParts: buildConvertedPartsFromFixtureDir(
          E2E_IMPORT_SLUG,
          'valid',
        ),
        meta: {
          name: 'E2E Import',
          description: '余白の広いテーマ',
          coversMember: true,
          coversEc: false,
        },
        tokenOverrides: extractThemeTokenOverrides({
          slug: E2E_IMPORT_SLUG,
          parts: [{ fileLabel: 'layout.shell.html', html: layoutHtml }],
        }),
      });

      const themeDir = join(outputRoot, E2E_IMPORT_SLUG);
      const emittedMeta = readFileSync(join(themeDir, 'theme.meta.ts'), 'utf8');
      assert.match(emittedMeta, /余白の広いテーマ/);
      assert.match(emittedMeta, /coversMember: true/);
      assert.match(emittedMeta, /coversEc: false/);
      assert.ok(existsSync(join(themeDir, 'layout.tsx')));
      assert.ok(existsSync(join(themeDir, 'index.ts')));
      assert.ok(existsSync(join(themeDir, 'tokens.css')));
      assert.ok(existsSync(join(themeDir, 'pages/HomePage.tsx')));
      assert.ok(existsSync(join(themeDir, 'pages/ArticleListPage.tsx')));
      assert.ok(existsSync(join(themeDir, 'pages/ArticleDetailPage.tsx')));
      assert.ok(existsSync(join(themeDir, 'pages/StaticPage.tsx')));
      assert.ok(existsSync(join(themeDir, 'pages/ArticlesHubPage.tsx')));
      assert.ok(existsSync(join(themeDir, 'pages/FormPage.tsx')));
      assert.ok(existsSync(join(themeDir, 'pages/FormView.tsx')));
      assert.ok(existsSync(join(themeDir, 'pages/TopPage.tsx')));
      assert.ok(existsSync(join(themeDir, 'cms-html-source.ts')));
      assert.equal(written.filter((path) => path.endsWith('.html')).length, 0);
      assert.ok(written.some((path) => path.endsWith('cms-html-source.ts')));
      assert.match(
        readFileSync(join(themeDir, 'cms-html-source.ts'), 'utf8'),
        /min-h-screen/,
      );
      assert.doesNotMatch(
        readFileSync(join(themeDir, 'index.ts'), 'utf8'),
        /cms-html-source/,
      );

      assertEmittedIndexAndTokens(
        themeDir,
        E2E_IMPORT_SLUG,
        'E2eImport',
        '#a855f7',
      );
      assertAsyncPageSources(themeDir, 'E2eImport');

      const articleListSource = readFileSync(
        join(themeDir, 'pages/ArticleListPage.tsx'),
        'utf8',
      );
      assert.match(articleListSource, /\{title}/);
      assert.match(articleListSource, /introBodyHtml/);
      assert.match(articleListSource, /className=['"]group py-6['"]/);
      assert.doesNotMatch(articleListSource, /className=['"]space-y-3['"]/);
      assert.doesNotMatch(articleListSource, /import Link from 'next\/link'/);

      const layoutSource = readFileSync(join(themeDir, 'layout.tsx'), 'utf8');
      assert.doesNotMatch(layoutSource, /<SiteFooter[\s/>]/);
      assert.doesNotMatch(layoutSource, /<SiteNav[\s>/]/);
      assert.match(layoutSource, /ImportedSiteNav/);
      assert.doesNotMatch(layoutSource, /ImportedSiteNavItems/);
      assert.doesNotMatch(layoutSource, /from 'next\/font\/google'/);
      assert.match(layoutSource, /from '\.\/cms-html-source'/);
      assert.match(layoutSource, /void cmsHtmlSource/);
      assert.doesNotMatch(layoutSource, /navItems\.filter/);
      assert.match(layoutSource, /settings\.siteFooterDescriptionHtml/);
      assert.match(
        layoutSource,
        /await sanitizeHtml\(settings\.siteFooterDescriptionHtml\)/,
      );
      assert.match(layoutSource, /safeSiteFooterDescriptionHtml/);
      assert.doesNotMatch(
        layoutSource,
        /dangerouslySetInnerHTML=\{\{ __html: settings\.siteFooterDescriptionHtml/,
      );
      assert.match(layoutSource, /footerLinkColumns\.map/);
    } finally {
      rmSync(outputRoot, { recursive: true, force: true });
    }
  });
});

describe('theme-import/emit-theme-package — corp', () => {
  /** corp fixture は inline footer と list-map を emits する */
  it('writes corp theme with preserved footer and list-map article list', () => {
    const outputRoot = mkdtempSync(join(tmpdir(), 'shocotte-corp-emit-'));

    try {
      const layoutHtml = readThemeImportFixture('corp', 'layout.shell.html');
      const corpManifest = parseThemeImportManifestJson(
        readThemeImportFixture('corp', 'theme.import.meta.json'),
      );
      emitThemePackage({
        slug: CORP_SLUG,
        outputRoot,
        convertedParts: buildConvertedPartsFromFixtureDir(CORP_SLUG, 'corp', {
          skipHomeLint: true,
        }),
        meta: {
          name: 'Corp',
          description: 'Corporate site theme imported from HTML parts',
        },
        themeI18nStrings: corpManifest.strings,
        tokenOverrides: extractThemeTokenOverrides({
          slug: CORP_SLUG,
          parts: [{ fileLabel: 'layout.shell.html', html: layoutHtml }],
        }),
      });

      const themeDir = join(outputRoot, CORP_SLUG);
      assertEmittedIndexAndTokens(themeDir, CORP_SLUG, 'Corp', '#0f766e');
      assertAsyncPageSources(themeDir, 'Corp');
      assertCorpLayoutAndArticleList(themeDir);

      const homeSource = readFileSync(
        join(themeDir, 'pages/HomePage.tsx'),
        'utf8',
      );
      assert.match(homeSource, /htmlBodies/);
      assert.match(homeSource, /showArticlesSection/);
      assert.doesNotMatch(homeSource, /sections\.map/);
      assert.doesNotMatch(homeSource, /from 'ts-pattern'/);
      assert.match(homeSource, /未来を創る、確かな技術力/);
      assert.match(homeSource, /className=['"]flex flex-col['"]/);

      const formViewSource = readFileSync(
        join(themeDir, 'pages/FormView.tsx'),
        'utf8',
      );
      assert.match(formViewSource, /\{t\('ui\.common\.submit'\)}/);
      assert.match(formViewSource, /usePublicI18n/);
    } finally {
      rmSync(outputRoot, { recursive: true, force: true });
    }
  });
});

describe('theme-import/emit-theme-package — validation', () => {
  /** layout.shell 無しは emit できない */
  it('requires layout.shell part', () => {
    const outputRoot = mkdtempSync(join(tmpdir(), 'shocotte-theme-emit-'));

    try {
      assert.throws(() =>
        emitThemePackage({
          slug: E2E_IMPORT_SLUG,
          outputRoot,
          convertedParts: {
            'page.home': '<div />',
          },
        }),
      );
    } finally {
      rmSync(outputRoot, { recursive: true, force: true });
    }
  });
});

describe('theme-import/emit-theme-package — tokens', () => {
  /** tokenOverrides を tokens.css に反映する */
  it('applies token overrides in buildTokensCss', () => {
    const css = buildTokensCss('demo', { accent: '#a855f7' });
    assert.match(css, /\.theme-demo/);
    assert.match(css, /--shocotte-accent:\s*#a855f7/);
    assert.match(css, /--shocotte-background:\s*#ffffff/);
  });
});
