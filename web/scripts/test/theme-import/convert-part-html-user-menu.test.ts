import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { parseFragment, type DefaultTreeAdapterTypes } from 'parse5';

import { convertThemePartHtml } from '../../theme-import/convert-part-html';
import {
  userMenuPlaceholderShowsRegister,
  withUserMenuGuestShowRegister,
} from '../../theme-import/convert-part-html-user-menu';

/** parse5 要素 */
type HtmlElement = DefaultTreeAdapterTypes.Element;

/**
 * HTML 断片の先頭要素を取る
 *
 * @param html HTML
 */
function firstElement(html: string): HtmlElement {
  const fragment = parseFragment(html);
  const el = fragment.childNodes.find(
    (node) => node.nodeName !== '#text' && node.nodeName !== '#comment',
  );
  assert.ok(el);
  return el as HtmlElement;
}

describe('theme-import/user-menu placeholder register', () => {
  /** 会員登録文言があれば true */
  it('detects register label in placeholder', () => {
    assert.equal(
      userMenuPlaceholderShowsRegister(
        firstElement(
          '<div data-shocotte-slot="user-menu"><span>ログイン</span><span>会員登録</span></div>',
        ),
      ),
      true,
    );
  });

  /** ログインだけなら false */
  it('returns false when placeholder has login only', () => {
    assert.equal(
      userMenuPlaceholderShowsRegister(
        firstElement(
          '<div data-shocotte-slot="user-menu"><span>ログイン</span></div>',
        ),
      ),
      false,
    );
  });

  /** href でも検出する */
  it('detects /member/register href', () => {
    assert.equal(
      userMenuPlaceholderShowsRegister(
        firstElement(
          '<div data-shocotte-slot="user-menu"><a href="/member/register">Join</a></div>',
        ),
      ),
      true,
    );
  });

  /** JSX に prop を載せる */
  it('appends guestShowRegister to SiteUserMenu expression', () => {
    assert.equal(
      withUserMenuGuestShowRegister(
        '<SiteUserMenu user={session.user} canAccessBackend={canAccessBackend} settings={settings} />',
        false,
      ),
      '<SiteUserMenu user={session.user} canAccessBackend={canAccessBackend} settings={settings} guestShowRegister={false} />',
    );
  });

  /** convert がプレースホルダに追随する */
  it('emits guestShowRegister from layout.shell placeholder', () => {
    const withRegister = convertThemePartHtml({
      slug: 'e2e-import',
      partId: 'layout.shell',
      skipLint: true,
      html: `<div class="theme-e2e-import">
<header>
<nav data-shocotte-slot="nav"><a data-shocotte-bind="nav.label" data-shocotte-bind-href="nav.href" href="/">Home</a></nav>
<div data-shocotte-slot="user-menu" class="shrink-0">
  <span class="whitespace-nowrap"><span>ログイン</span><span>会員登録</span></span>
</div>
<div data-shocotte-slot="header-extras" class="shrink-0"></div>
</header>
<main data-shocotte-slot="children"></main>
</div>`,
    });
    assert.match(withRegister, /guestShowRegister=\{true}/);

    const loginOnly = convertThemePartHtml({
      slug: 'e2e-import',
      partId: 'layout.shell',
      skipLint: true,
      html: `<div class="theme-e2e-import">
<header>
<nav data-shocotte-slot="nav"><a data-shocotte-bind="nav.label" data-shocotte-bind-href="nav.href" href="/">Home</a></nav>
<div data-shocotte-slot="user-menu" class="shrink-0">
  <span class="whitespace-nowrap"><span>ログイン</span></span>
</div>
<div data-shocotte-slot="header-extras" class="shrink-0"></div>
</header>
<main data-shocotte-slot="children"></main>
</div>`,
    });
    assert.match(loginOnly, /guestShowRegister=\{false}/);
  });
});
