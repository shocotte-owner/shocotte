import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  extractClassNameFromAttrText,
  extractNavLinkClassName,
  wrapNavSlotAsImportedSiteNav,
} from '../../theme-import/convert-part-html-list-map';

describe('theme-import/nav items map', () => {
  /** nav スロットを ImportedSiteNav（class + linkClass）へ畳む */
  it('wraps nav slot as ImportedSiteNav with nav and link classNames', () => {
    const lines = wrapNavSlotAsImportedSiteNav(
      ' className="hidden min-w-0 items-center gap-8 md:flex"',
      [
        '<a className="text-sm text-muted aria-[current=page]:text-accent" href={navItem.href}>',
        '{navItem.label}',
        '</a>',
      ],
    );

    assert.equal(lines.length, 1);
    assert.match(lines[0] ?? '', /<ImportedSiteNav /);
    assert.match(
      lines[0] ?? '',
      /className="hidden min-w-0 items-center gap-8 md:flex"/,
    );
    assert.match(lines[0] ?? '', /items=\{navItems}/);
    assert.match(
      lines[0] ?? '',
      /linkClassName="text-sm text-muted aria-\[current=page]:text-accent"/,
    );
    assert.doesNotMatch(lines[0] ?? '', /item\.type === "link"/);
  });

  /** class が無いテンプレでも空文字で描画コンポーネントを出す */
  it('emits ImportedSiteNav when classNames are missing', () => {
    const lines = wrapNavSlotAsImportedSiteNav('', [
      '<a href={navItem.href}>{navItem.label}</a>',
    ]);

    assert.match(
      lines[0] ?? '',
      /<ImportedSiteNav className="" items=\{navItems} linkClassName="" \/>/,
    );
  });

  /** className 抽出は SiteNavCurrentAnchor 書き換え後も動く */
  it('extracts className after current-anchor rewrite', () => {
    assert.equal(
      extractNavLinkClassName([
        '<SiteNavCurrentAnchor key={navItem.href} className="foo bar" href={navItem.href}>',
        '{navItem.label}',
        '</SiteNavCurrentAnchor>',
      ]),
      'foo bar',
    );
  });

  /** formatAttributeText 由来の className を取り出せる */
  it('extracts className from attribute text', () => {
    assert.equal(
      extractClassNameFromAttrText(
        ' className="hidden items-center gap-8 md:flex"',
      ),
      'hidden items-center gap-8 md:flex',
    );
  });
});
