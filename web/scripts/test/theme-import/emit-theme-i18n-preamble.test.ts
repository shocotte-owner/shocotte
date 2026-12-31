/**
 * emit i18n preamble — 未使用 import を出さない
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildThemePageI18nPreamble } from '../../theme-import/emit-theme-i18n-preamble';

describe('theme-import/emit-theme-i18n-preamble', () => {
  /** ts() だけの JSX では createServerPublicTranslate を import しない */
  it('omits createServerPublicTranslate when only ts() is used', () => {
    const preamble = buildThemePageI18nPreamble(
      `<p>{ts('memberLogin.title')}</p>`,
      'folio',
    );

    assert.match(preamble.imports, /fetchPublicI18n/);
    assert.match(preamble.imports, /createServerThemeTranslate/);
    assert.doesNotMatch(preamble.imports, /createServerPublicTranslate/);
    assert.doesNotMatch(preamble.setup, /\bconst t =/);
    assert.match(preamble.setup, /\bconst ts =/);
    assert.equal(preamble.async, true);
  });

  /** t() があるときは createServerPublicTranslate を import する */
  it('imports createServerPublicTranslate when t() is used', () => {
    const preamble = buildThemePageI18nPreamble(
      `<a>{t('ui.articles.viewAll')}</a>`,
      'folio',
    );

    assert.match(preamble.imports, /createServerPublicTranslate/);
    assert.match(preamble.imports, /fetchPublicI18n/);
    assert.doesNotMatch(preamble.imports, /createServerThemeTranslate/);
    assert.match(preamble.setup, /\bconst t =/);
  });

  /** t() と ts() の併用では両方を import する */
  it('imports both helpers when t() and ts() are used', () => {
    const preamble = buildThemePageI18nPreamble(
      `<h2>{ts('home.articlesTitle')}</h2><a>{t('ui.articles.viewAll')}</a>`,
      'folio',
    );

    assert.match(preamble.imports, /createServerPublicTranslate/);
    assert.match(preamble.imports, /createServerThemeTranslate/);
    assert.match(preamble.setup, /\bconst t =/);
    assert.match(preamble.setup, /\bconst ts =/);
  });

  /** props 済みの publicI18n では fetch しない（EC 注文系） */
  it('skips fetch when publicI18n is already provided', () => {
    const preamble = buildThemePageI18nPreamble(
      `<a href={publicHref('/shop', publicI18n)}>shop</a>`,
      'atelier',
      { providedBindings: ['publicI18n', 't'] },
    );

    assert.equal(preamble.imports, '');
    assert.equal(preamble.setup, '');
    assert.equal(preamble.async, false);
  });

  /** props 済みの t では createServerPublicTranslate しない */
  it('skips createServerPublicTranslate when t is already provided', () => {
    const preamble = buildThemePageI18nPreamble(
      `<p>{t('ui.ec.cartTitle')}</p>`,
      'atelier',
      { providedBindings: ['publicI18n', 't'] },
    );

    assert.equal(preamble.imports, '');
    assert.equal(preamble.setup, '');
    assert.doesNotMatch(preamble.setup, /\bconst t =/);
  });
});
