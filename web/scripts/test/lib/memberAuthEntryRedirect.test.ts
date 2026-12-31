import {
  memberAuthLinkHref,
  memberReturnPath,
  memberReturnPathForPage,
} from '@/lib/memberAuthEntryRedirect';
import type { PublicLocaleRoutingConfig } from '@/lib/publicLocaleRoutingConfig';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

const CONFIG: PublicLocaleRoutingConfig = {
  i18nEnabled: true,
  primaryLocale: 'ja',
  availableLocales: ['ja', 'en'],
};

describe('member authentication return path', () => {
  /** クライアント遷移では直前の現在地で上書きし、クエリを残す */
  it('tracks the latest public page across navigation', () => {
    let previous = memberReturnPathForPage('/shop', null, CONFIG);
    previous = memberReturnPathForPage('/en/articles?page=3', previous, CONFIG);
    assert.equal(previous, '/articles?page=3');
    for (const auth of [
      '/member/login',
      '/member/register',
      '/member/forgot-password',
      '/member/reset-password?token=abc',
    ]) {
      previous = memberReturnPathForPage(auth, previous, CONFIG);
      assert.equal(previous, '/articles?page=3');
    }
  });

  /** 明示した戻り先を優先し、不正指定は以前の戻り先に置き換えない */
  it('prioritizes explicit redirect and rejects invalid values', () => {
    assert.equal(
      memberReturnPathForPage(
        '/member/login?redirect=%2Fshop%2Fcheckout',
        '/shop',
        CONFIG,
      ),
      '/shop/checkout',
    );
    for (const value of [
      'https://evil.example/',
      '//evil.example/',
      '/en/member/login',
      '/member/register/',
      '',
    ]) {
      assert.equal(
        memberReturnPathForPage(
          `/member/register?redirect=${encodeURIComponent(value)}`,
          '/shop',
          CONFIG,
        ),
        null,
      );
      assert.equal(memberReturnPath(value, CONFIG), null);
    }
  });

  /** 注文完了・帳票・領収ページを戻り先に含める */
  it('retains order completion and document destinations', () => {
    for (const path of [
      '/shop/order-complete',
      '/shop/order-complete/documents/receipt',
      '/shop/receipts/token',
      '/shop/orders/ORDER-123/documents/invoice',
    ]) {
      const previous = memberReturnPathForPage(path, '/shop/checkout', CONFIG);
      assert.equal(
        memberReturnPathForPage('/member/register', previous, CONFIG),
        path,
      );
      assert.equal(
        memberReturnPathForPage('/member/login?verified=1', previous, CONFIG),
        path,
      );
    }
  });

  /** 共通リンクに戻り先を付け、既存クエリと locale を維持する */
  it('propagates return paths through shared authentication links', () => {
    assert.equal(
      memberAuthLinkHref(
        '/en/member/login?verified=1',
        '/articles?page=2',
        CONFIG,
      ),
      '/en/member/login?verified=1&redirect=%2Farticles%3Fpage%3D2',
    );
    assert.equal(
      memberAuthLinkHref(
        '/member/forgot-password',
        '/shop/order-complete',
        CONFIG,
      ),
      '/member/forgot-password?redirect=%2Fshop%2Forder-complete',
    );
    for (const href of [
      '/shop',
      'https://evil.example/member/login',
      '//evil.example/member/login',
      '/member/login?redirect=/shop/checkout',
    ]) {
      assert.equal(memberAuthLinkHref(href, '/articles', CONFIG), href);
    }
    assert.equal(
      memberAuthLinkHref('/member/login', null, CONFIG),
      '/member/login',
    );
  });
});

describe('member return path localization', () => {
  /** i18n 無効時は locale に見える一般パスを削らない */
  it('keeps ordinary paths when localization is disabled', () => {
    assert.equal(
      memberReturnPath('/en/articles?q=test#section', {
        ...CONFIG,
        i18nEnabled: false,
      }),
      '/en/articles?q=test#section',
    );
    assert.equal(memberReturnPathForPage('/member/login', null, CONFIG), null);
  });
});
