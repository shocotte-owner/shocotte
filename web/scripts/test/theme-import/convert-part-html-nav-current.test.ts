import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { convertThemePartHtml } from '../../theme-import/convert-part-html';
import { rewriteNavTemplateCurrentAnchors } from '../../theme-import/convert-part-html-nav-current';

describe('theme-import/nav current', () => {
  /** テンプレの a を SiteNavCurrentAnchor にし、静的 aria-current は落とす */
  it('rewrites nav anchors and strips static aria-current', () => {
    const rewritten = rewriteNavTemplateCurrentAnchors([
      '<a className="text-muted aria-[current=page]:text-accent" aria-current="page" href={navItem.href}>',
      '{navItem.label}',
      '</a>',
    ]);

    assert.match(rewritten.join('\n'), /<SiteNavCurrentAnchor /);
    assert.match(rewritten.join('\n'), /<\/SiteNavCurrentAnchor>/);
    assert.match(rewritten.join('\n'), /aria-\[current=page]:text-accent/);
    assert.doesNotMatch(rewritten.join('\n'), /aria-current="page"/);
    assert.doesNotMatch(rewritten.join('\n'), /<a /);
  });

  /** デザインが aria-[current=page] を書いていれば class は残し、色 class は捏造しない */
  it('keeps designed current variant and does not invent accent color', () => {
    const jsx = convertThemePartHtml({
      slug: 'e2e-import',
      partId: 'layout.shell',
      skipLint: true,
      html: `<div class="theme-e2e-import">
<header>
<nav data-shocotte-slot="nav" class="flex gap-4">
  <a
    data-shocotte-bind="nav.label"
    data-shocotte-bind-href="nav.href"
    href="/"
    class="text-muted hover:text-accent aria-[current=page]:text-accent"
  >ホーム</a>
</nav>
<div data-shocotte-slot="user-menu"></div>
</header>
<main data-shocotte-slot="children"></main>
</div>`,
    });

    assert.match(jsx, /<ImportedSiteNav /);
    assert.match(
      jsx,
      /linkClassName="text-muted hover:text-accent aria-\[current=page]:text-accent"/,
    );
    assert.doesNotMatch(jsx, /aria-current="page"/);
  });

  /** カレント色の指示が無いテンプレへ、色 class を足さない */
  it('does not invent current color classes when the template omits them', () => {
    const jsx = convertThemePartHtml({
      slug: 'e2e-import',
      partId: 'layout.shell',
      skipLint: true,
      html: `<div class="theme-e2e-import">
<header>
<nav data-shocotte-slot="nav">
  <a data-shocotte-bind="nav.label" data-shocotte-bind-href="nav.href" href="/" class="text-muted">ホーム</a>
</nav>
<div data-shocotte-slot="user-menu"></div>
</header>
<main data-shocotte-slot="children"></main>
</div>`,
    });

    assert.match(jsx, /<ImportedSiteNav /);
    assert.match(jsx, /linkClassName="text-muted"/);
    assert.doesNotMatch(jsx, /aria-\[current=page]/);
    assert.doesNotMatch(jsx, /aria-current="page"/);
  });

  /** テンプレに静的カレントがあっても全リンクへ焼き付けない */
  it('does not bake current onto every imported nav link', () => {
    const jsx = convertThemePartHtml({
      slug: 'e2e-import',
      partId: 'layout.shell',
      skipLint: true,
      html: `<div class="theme-e2e-import">
<header>
<nav data-shocotte-slot="nav">
  <a data-shocotte-bind="nav.label" data-shocotte-bind-href="nav.href" href="/" aria-current="page">ホーム</a>
</nav>
<div data-shocotte-slot="user-menu"></div>
</header>
<main data-shocotte-slot="children"></main>
</div>`,
    });

    assert.match(jsx, /<ImportedSiteNav /);
    assert.doesNotMatch(jsx, /aria-current="page"/);
  });
});
