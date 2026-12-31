import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  buildPartSampleHtml,
  buildThemeBriefMarkdown,
} from '../../theme-import/brief';
import {
  LAYOUT_SHELL_HTML_CONSTRAINTS,
  THEME_IMPORT_GLOBAL_CONSTRAINTS,
  getThemePartById,
} from '../../theme-import/catalog';
import {
  POST_IMPORT_CONVERT_STRIP_BRIEF,
  POST_IMPORT_CONVERT_STRIP_CONSTRAINTS,
  POST_IMPORT_CONVERT_STRIP_MCP_BULLETS,
  POST_IMPORT_LAYOUT_SHELL_VISUAL_CONSTRAINTS,
  POST_IMPORT_VISUAL_CONTRACT_BRIEF,
  POST_IMPORT_VISUAL_CONTRACT_MCP_BULLETS,
  postImportContractForbiddenOverConstraintPhrases,
} from '../../theme-import/catalog-post-import-visual-contract';
import { buildThemeGenerationGuideMarkdown } from '../../theme-mcp/handlers';

describe('theme-import/catalog-post-import-visual-contract — layout and brief', () => {
  /** V1–V3 は layout.shell 制約経路に載る */
  it('puts post-import visual rules on layout.shell catalog constraints', () => {
    for (const rule of POST_IMPORT_LAYOUT_SHELL_VISUAL_CONSTRAINTS) {
      assert.equal(
        LAYOUT_SHELL_HTML_CONSTRAINTS.includes(rule),
        true,
        `missing layout.shell constraint: ${rule}`,
      );
      assert.match(
        getThemePartById('layout.shell').htmlConstraints.join('\n'),
        new RegExp(rule.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')),
      );
    }
  });

  /** ブリーフと MCP 生成ガイドが同じ契約を載せる */
  it('exposes the same contract on brief and MCP generation guide', () => {
    const brief = buildThemeBriefMarkdown('demo-theme');
    assert.match(brief, /取込後見た目契約/);
    assert.equal(brief.includes(POST_IMPORT_VISUAL_CONTRACT_BRIEF), true);

    const guide = buildThemeGenerationGuideMarkdown();
    for (const bullet of POST_IMPORT_VISUAL_CONTRACT_MCP_BULLETS) {
      assert.equal(
        guide.includes(bullet),
        true,
        `MCP guide missing: ${bullet}`,
      );
    }
  });

  /** ナビ／user-menu／header-extras スロット説明が取込後契約に触れる */
  it('documents nav and header chrome post-import behavior on slots', () => {
    const nav = getThemePartById('layout.shell').slots.find(
      (slot) => slot.id === 'nav',
    );
    const userMenu = getThemePartById('layout.shell').slots.find(
      (slot) => slot.id === 'user-menu',
    );
    const headerExtras = getThemePartById('layout.shell').slots.find(
      (slot) => slot.id === 'header-extras',
    );
    assert.ok(nav);
    assert.ok(userMenu);
    assert.ok(headerExtras);
    assert.match(nav.description, /shrink-0/);
    assert.match(nav.description, /会員導線は置かない/);
    assert.match(userMenu.description, /SiteUserMenu/);
    assert.match(userMenu.description, /プレースホルダ/);
    assert.match(headerExtras.description, /LanguageSwitcher/);
    assert.match(headerExtras.description, /カート/);
    assert.match(headerExtras.description, /flex\+gap/);
    assert.match(headerExtras.description, /焼かない/);
    assert.equal(headerExtras.requiredInInput, true);
    const footerLinkColumns = getThemePartById('layout.shell').slots.find(
      (slot) => slot.id === 'footer-link-columns',
    );
    assert.ok(footerLinkColumns);
    assert.match(footerLinkColumns.description, /会員導線は置かない/);
  });

  /** layout.shell サンプルは取込後ヘッダ前提（非 nav は shrink-0、nav は min-w-0） */
  it('shows post-import header flex assumptions in layout.shell sample', () => {
    const html = buildPartSampleHtml('demo-theme', 'layout.shell');
    assert.match(html, /<header class="flex items-center/);
    assert.match(
      html,
      /data-shocotte-slot="site-name"[\s\S]*?class="[^"]*\bshrink-0\b/,
    );
    assert.match(
      html,
      /data-shocotte-slot="user-menu" class="[^"]*\bshrink-0\b/,
    );
    assert.match(
      html,
      /data-shocotte-slot="header-extras" class="[^"]*\bshrink-0\b/,
    );
    assert.match(html, /data-shocotte-slot="nav" class="[^"]*\bmin-w-0\b/);
    assert.match(
      html,
      /data-shocotte-bind="nav\.label"[\s\S]*?class="[^"]*\bshrink-0\b[^"]*\bwhitespace-nowrap\b/,
    );
  });

  /** デザイン味を狭める過剰制約語を契約文に入れない */
  it('does not encode over-constraints that narrow design taste', () => {
    const corpus = [
      ...POST_IMPORT_LAYOUT_SHELL_VISUAL_CONSTRAINTS,
      ...POST_IMPORT_CONVERT_STRIP_CONSTRAINTS,
      POST_IMPORT_VISUAL_CONTRACT_BRIEF,
      POST_IMPORT_CONVERT_STRIP_BRIEF,
      ...POST_IMPORT_VISUAL_CONTRACT_MCP_BULLETS,
      ...POST_IMPORT_CONVERT_STRIP_MCP_BULLETS,
    ].join('\n');

    for (const phrase of postImportContractForbiddenOverConstraintPhrases()) {
      assert.equal(
        corpus.includes(phrase),
        false,
        `over-constraint phrase must not appear: ${phrase}`,
      );
    }
  });
});

describe('theme-import/catalog-post-import-visual-contract — convert strip', () => {
  /** C4: 変換そぎ落とし契約がグローバル制約・ブリーフ・MCP に載る */
  it('puts convert-strip contracts on global catalog, brief, and MCP guide', () => {
    for (const rule of POST_IMPORT_CONVERT_STRIP_CONSTRAINTS) {
      assert.equal(
        THEME_IMPORT_GLOBAL_CONSTRAINTS.includes(rule),
        true,
        `missing global constraint: ${rule}`,
      );
    }

    const brief = buildThemeBriefMarkdown('demo-theme');
    assert.equal(brief.includes(POST_IMPORT_CONVERT_STRIP_BRIEF), true);

    const guide = buildThemeGenerationGuideMarkdown();
    for (const bullet of POST_IMPORT_CONVERT_STRIP_MCP_BULLETS) {
      assert.equal(
        guide.includes(bullet),
        true,
        `MCP guide missing strip contract: ${bullet}`,
      );
    }

    assert.match(brief, /bind の外/);
    assert.match(guide, /先頭 1 件/);
    assert.match(brief, /form-view/);
    assert.match(guide, /form-view は取込後ルートが常に/);
    assert.match(
      getThemePartById('page.form').htmlConstraints.join('\n'),
      /form-view のルートは取込後常に/,
    );
    assert.match(
      getThemePartById('page.form').slots.find((s) => s.id === 'form-view')
        ?.description ?? '',
      /常に form/,
    );
  });
});
