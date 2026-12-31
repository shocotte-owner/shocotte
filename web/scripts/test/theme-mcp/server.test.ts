import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { serializeThemeCatalog } from '../../theme-import/catalog-serialize';
import { themeImportViolationHasCode } from '../../theme-import/violation-codes';
import {
  checkThemeGenerationReadiness,
  fetchThemeConversionContext,
  lintThemePartHtmlForMcp,
  parseBriefSlugFromUri,
  readRegisteredThemesResource,
  readThemeBriefResource,
  readThemeCatalogResource,
  readThemeGenerationGuideResource,
  THEME_BRIEF_URI_PREFIX,
  THEME_GENERATION_GUIDE_URI,
  THEME_REGISTERED_URI,
} from '../../theme-mcp/handlers';

describe('theme-mcp/resources', () => {
  /** カタログリソースに 20 部品と CMS bind 全一覧が含まれる */
  it('catalog resource includes 20 theme parts and CMS binds', () => {
    const resource = readThemeCatalogResource();
    const catalog = JSON.parse(resource.text) as ReturnType<
      typeof serializeThemeCatalog
    > & {
      registeredThemes: Array<{ slug: string }>;
    };

    assert.equal(catalog.parts.length, 20);
    assert.ok(Array.isArray(catalog.binds));
    assert.ok(
      catalog.binds.some(
        (entry) =>
          entry.attr === 'data-shocotte-bind' &&
          entry.key === 'article.tagLabel',
      ),
    );
    assert.ok(
      catalog.registeredThemes.some((theme) => theme.slug === 'default'),
    );
    assert.equal(resource.mimeType, 'application/json');
    assert.equal(resource.uri, 'shocotte://theme/catalog');
  });

  /** 登録済みテーマリソースに default が含まれる */
  it('registered themes resource lists bundled default', () => {
    const resource = readRegisteredThemesResource();
    assert.equal(resource.uri, THEME_REGISTERED_URI);
    const payload = JSON.parse(resource.text) as {
      themes: Array<{ slug: string; origin: string }>;
    };
    assert.ok(payload.themes.some((theme) => theme.slug === 'default'));
  });

  /** 不正 slug のブリーフは拒否する */
  it('rejects invalid slug for brief resource', () => {
    assert.throws(() => readThemeBriefResource('INVALID'), /invalid/i);
    assert.throws(
      () => parseBriefSlugFromUri(`${THEME_BRIEF_URI_PREFIX}_shared`),
      /reserved/i,
    );
  });

  /** 合法 slug のブリーフ Markdown を返す */
  it('returns brief markdown for a valid slug', () => {
    const resource = readThemeBriefResource('my-corp');
    assert.match(resource.text, /my-corp/);
    assert.match(resource.text, /内側 1 段/);
    assert.match(resource.text, /font-sans/);
    assert.match(resource.text, /インライン SVG/);
    assert.equal(resource.mimeType, 'text/markdown');
  });

  /** 変換コンテキストにカタログとブリーフを含める */
  it('fetch_theme_conversion_context bundles catalog and brief', () => {
    const context = fetchThemeConversionContext('my-corp');
    assert.equal(context.slug, 'my-corp');
    assert.equal(context.themeScopeClass, 'theme-my-corp');
    assert.equal(context.manifestFileName, 'theme.import.meta.json');
    assert.equal(context.catalog.parts.length, 20);
    assert.ok(
      context.catalog.binds.some(
        (entry) =>
          entry.attr === 'data-shocotte-bind' &&
          entry.key === 'form.part.label',
      ),
    );
    assert.match(context.briefMarkdown, /my-corp/);
    assert.match(context.briefMarkdown, /theme\.import\.meta\.json/);
    assert.match(context.briefMarkdown, /インライン SVG/);
    const homeConstraints = context.catalog.parts.find(
      (part) => part.id === 'page.home',
    )?.htmlConstraints;
    assert.ok(homeConstraints?.some((text) => text.includes('インライン SVG')));
    const layoutConstraints = context.catalog.parts.find(
      (part) => part.id === 'layout.shell',
    )?.htmlConstraints;
    assert.ok(
      layoutConstraints?.some((text) => text.includes('theme-my-corp')),
    );
  });

  /** 登録済みテーマ slug は MCP 生成用に拒否する */
  it('rejects registered slug for generation context', () => {
    assert.throws(
      () => fetchThemeConversionContext('default'),
      /already registered/i,
    );
    assert.throws(
      () => readThemeBriefResource('default'),
      /already registered/i,
    );
  });
});

describe('theme-mcp/resources — generation guide', () => {
  /** 生成前ガイドは人間に識別子を聞く */
  it('generation guide resource tells AI to ask the human', () => {
    const resource = readThemeGenerationGuideResource();
    assert.equal(resource.uri, THEME_GENERATION_GUIDE_URI);
    assert.match(resource.text, /上記以外/);
    assert.match(resource.text, /theme\.import\.meta\.json/);
    assert.match(resource.text, /list_registered_themes/);
    assert.match(resource.text, /catalog\.binds/);
    assert.match(resource.text, /data-shocotte-token/);
    assert.match(resource.text, /font-sans/);
    assert.match(resource.text, /太さ/);
    assert.match(resource.text, /警告/);
    assert.match(resource.text, /layout に next\/font は書かない/);
    assert.match(resource.text, /user-menu/);
    assert.match(resource.text, /page\.member-login/);
    assert.match(resource.text, /全 5 必須ではない/);
    assert.doesNotMatch(resource.text, /選ぶ/);
  });

  /** 生成ガイドに Tailwind バージョンや Play CDN を焼かない（直下 section 契約を書く） */
  it('generation guide states html section split and omits preview engines', () => {
    const resource = readThemeGenerationGuideResource();
    assert.match(resource.text, /公開サイトと同じ Tailwind/);
    assert.match(resource.text, /プレビュー専用の別エンジン/);
    assert.match(resource.text, /1 要素 = 1 つの CMS html 行/);
    assert.match(resource.text, /相対 `href`/);
    assert.doesNotMatch(resource.text, /Tailwind v\d/);
    assert.doesNotMatch(resource.text, /cdn\.tailwindcss/i);
    assert.doesNotMatch(resource.text, /play\.tailwindcss/i);
  });

  /** プレビューは公開と同じ nav shell CSS リソースを使う */
  it('generation guide points at imported-nav-shell.css for preview', () => {
    const resource = readThemeGenerationGuideResource();
    assert.match(resource.text, /imported-nav-shell\.css/);
    assert.match(
      resource.text,
      /プレビュー専用の別 CSS でヘッダ flex を上書きしない/,
    );
  });
});

describe('theme-mcp/resources — nav current', () => {
  /** 生成ガイドは nav カレント色を aria-current 指示に任せる */
  it('generation guide tells authors current color is aria current variant', () => {
    const resource = readThemeGenerationGuideResource();
    assert.match(resource.text, /aria-\[current=page]:/);
    assert.match(resource.text, /aria-current="page"/);
    assert.match(resource.text, /書かなければ色は変わらない/);
    assert.doesNotMatch(resource.text, /Tailwind v\d/);
  });
});

describe('theme-mcp/readiness', () => {
  /** slug 未指定時は登録済み一覧と上記以外を聞く */
  it('readiness tool asks the human when slug is missing', () => {
    const result = checkThemeGenerationReadiness();
    assert.equal(result.status, 'needs_user_input');
    if (result.status !== 'needs_user_input') {
      return;
    }

    assert.match(result.questionForUser, /既に登録されている識別子/);
    assert.match(result.questionForUser, /上記以外/);
    assert.doesNotMatch(result.questionForUser, /選ぶ/);
    assert.ok(result.missingFields.includes('themeIdentifier'));
    assert.ok(
      result.registeredThemes.some((theme) => theme.slug === 'default'),
    );
  });

  /** 登録済み slug は readiness で拒否し一覧を再提示する */
  it('readiness tool rejects registered slug with human message', () => {
    const result = checkThemeGenerationReadiness('default');
    assert.equal(result.status, 'needs_user_input');
    if (result.status !== 'needs_user_input') {
      return;
    }

    assert.match(result.questionForUser, /既に登録済み/);
    assert.match(result.questionForUser, /上記に含まれない/);
    assert.doesNotMatch(result.questionForUser, /選ぶ/);
  });

  /** 合法 slug では ready を返す */
  it('readiness tool returns ready for a valid slug', () => {
    const result = checkThemeGenerationReadiness('my-corp');
    assert.equal(result.status, 'ready');
    if (result.status !== 'ready') {
      return;
    }

    assert.equal(result.slug, 'my-corp');
    assert.equal(result.themeScopeClass, 'theme-my-corp');
    assert.match(result.nextStep, /user-menu inner chrome/);
    assert.match(result.nextStep, /nav aria-\[current=page]:/);
    assert.match(result.nextStep, /inline SVG/);
  });
});

describe('theme-mcp/lint', () => {
  /** 未知スロットの lint 違反を返す */
  it('lint tool reports unknown slot violations', () => {
    const result = lintThemePartHtmlForMcp({
      slug: 'my-corp',
      partId: 'layout.shell',
      html: `<div class="theme-my-corp flex min-h-screen flex-col">
  <header><div data-shocotte-slot="not-a-real-slot"></div><div data-shocotte-slot="user-menu"></div></header>
  <main data-shocotte-slot="children"></main>
</div>`,
    });

    assert.equal(result.slug, 'my-corp');
    assert.equal(result.expectedThemeScopeClass, 'theme-my-corp');
    assert.ok(
      result.violations.some((violation) =>
        themeImportViolationHasCode(violation, 'slot.unknown'),
      ),
      result.violations.join('\n'),
    );
  });
});
