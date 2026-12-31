import {
  configuredAdminPathForTest,
  resolveMiddlewareRewrite,
} from '@/lib/middlewareLogic';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

describe('admin middleware rewrite (prefix and public slug)', () => {
  /** 管理 prefix を内部 /admin へ rewrite する */
  it('maps configured admin prefix to internal /admin', () => {
    assert.equal(
      resolveMiddlewareRewrite('/admin/settings/general', 'admin'),
      '/admin/settings/general',
    );
    assert.equal(
      resolveMiddlewareRewrite('/secret/dashboard', 'secret'),
      '/admin/dashboard',
    );
  });

  /** 不一致の admin prefix は rewrite しない */
  it('does not rewrite wrong admin prefix', () => {
    assert.equal(resolveMiddlewareRewrite('/admin/dashboard', 'secret'), null);
  });

  /** 公開 CMS slug を /resolve へ rewrite する（管理 [slug] との衝突回避） */
  it('rewrites public slug to /resolve', () => {
    assert.equal(
      resolveMiddlewareRewrite('/contact', 'admin'),
      '/resolve/contact',
    );
    assert.equal(resolveMiddlewareRewrite('/about', 'admin'), '/resolve/about');
  });

  /** 予約済みトップレベル単体・実 page は rewrite しない */
  it('does not rewrite reserved top-level routes that exist', () => {
    assert.equal(resolveMiddlewareRewrite('/articles', 'admin'), null);
    assert.equal(resolveMiddlewareRewrite('/member/login', 'admin'), null);
    assert.equal(resolveMiddlewareRewrite('/resolve/about', 'admin'), null);
    assert.equal(resolveMiddlewareRewrite('/oauth/authorize', 'admin'), null);
  });

  /** OAuth 同意と短命ログイン入口以外の /oauth/* は欠けへ寄せる */
  it('rewrites unknown oauth paths to missing resolve', () => {
    assert.equal(
      resolveMiddlewareRewrite('/oauth', 'admin'),
      '/resolve/cms-not-found',
    );
    assert.equal(
      resolveMiddlewareRewrite('/oauth/token', 'admin'),
      '/resolve/cms-not-found',
    );
    assert.equal(
      resolveMiddlewareRewrite('/oauth/session-entry', 'admin'),
      '/resolve/cms-not-found',
    );
    assert.equal(
      resolveMiddlewareRewrite('/oauth/session-entry/ticket/extra', 'admin'),
      '/resolve/cms-not-found',
    );
  });

  /** 短命ログイン入口と consume はページへ届ける */
  it('does not rewrite oauth session entry', () => {
    assert.equal(
      resolveMiddlewareRewrite('/oauth/session-entry/ticket.sig', 'admin'),
      null,
    );
    assert.equal(
      resolveMiddlewareRewrite(
        '/oauth/session-entry/ticket.sig/consume',
        'admin',
      ),
      null,
    );
  });

  /** 複数セグメントの未知 path は欠け処理用 resolve へ寄せる */
  it('rewrites multi-segment unknown paths to missing resolve slug', () => {
    assert.equal(
      resolveMiddlewareRewrite('/foo/bar', 'admin'),
      '/resolve/cms-not-found',
    );
    assert.equal(
      resolveMiddlewareRewrite('/a/b/c', 'admin'),
      '/resolve/cms-not-found',
    );
  });

  /** カスタム管理パスは公開 slug より先に /admin へ寄せる */
  it('rewrites custom admin prefix before public slug logic', () => {
    assert.equal(
      resolveMiddlewareRewrite('/secret/settings/theme', 'secret'),
      '/admin/settings/theme',
    );
  });
});

describe('admin middleware rewrite (member and content depth)', () => {
  /** member の未知 path は欠け届け先へ（実在セグメントは残す） */
  it('rewrites unknown member paths to missing resolve', () => {
    assert.equal(
      resolveMiddlewareRewrite('/member/213', 'admin'),
      '/resolve/cms-not-found',
    );
    assert.equal(
      resolveMiddlewareRewrite('/member', 'admin'),
      '/resolve/cms-not-found',
    );
    assert.equal(
      resolveMiddlewareRewrite('/member/login/extra', 'admin'),
      '/resolve/cms-not-found',
    );
    assert.equal(resolveMiddlewareRewrite('/member/account', 'admin'), null);
    assert.equal(resolveMiddlewareRewrite('/member/register', 'admin'), null);
    assert.equal(
      resolveMiddlewareRewrite('/member/forgot-password', 'admin'),
      null,
    );
    assert.equal(
      resolveMiddlewareRewrite('/member/reset-password', 'admin'),
      null,
    );
  });

  /** articles / forms の深すぎる path と forms 単体を欠け届け先へ */
  it('rewrites deep articles/forms and bare forms to missing resolve', () => {
    assert.equal(
      resolveMiddlewareRewrite('/articles/x/y', 'admin'),
      '/resolve/cms-not-found',
    );
    assert.equal(resolveMiddlewareRewrite('/articles/only', 'admin'), null);
    assert.equal(
      resolveMiddlewareRewrite('/forms', 'admin'),
      '/resolve/cms-not-found',
    );
    assert.equal(resolveMiddlewareRewrite('/forms/contact', 'admin'), null);
    assert.equal(
      resolveMiddlewareRewrite('/forms/contact/extra', 'admin'),
      '/resolve/cms-not-found',
    );
  });
});

describe('admin middleware rewrite (shop paths)', () => {
  /** shop の既知パスは通し、未知は欠け届け先へ */
  it('passes known shop paths and rewrites unknown shop paths', () => {
    assert.equal(resolveMiddlewareRewrite('/shop', 'admin'), null);
    assert.equal(
      resolveMiddlewareRewrite('/shop/products/demo', 'admin'),
      null,
    );
    assert.equal(resolveMiddlewareRewrite('/shop/cart', 'admin'), null);
    assert.equal(resolveMiddlewareRewrite('/shop/checkout', 'admin'), null);
    assert.equal(
      resolveMiddlewareRewrite('/shop/order-complete', 'admin'),
      null,
    );
    assert.equal(resolveMiddlewareRewrite('/shop/orders', 'admin'), null);
    assert.equal(resolveMiddlewareRewrite('/shop/orders/ORD-1', 'admin'), null);
    assert.equal(resolveMiddlewareRewrite('/shop/shipping', 'admin'), null);
    assert.notEqual(
      resolveMiddlewareRewrite('/shop/shipping/extra', 'admin'),
      null,
    );
    assert.equal(
      resolveMiddlewareRewrite('/shop/products', 'admin'),
      '/resolve/cms-not-found',
    );
    assert.equal(
      resolveMiddlewareRewrite('/shop/unknown', 'admin'),
      '/resolve/cms-not-found',
    );
  });

  /** 完了画面の帳票サブルートは通し、不正 kind・余分は欠け届け先へ */
  it('passes order-complete document paths and rejects invalid ones', () => {
    assert.equal(
      resolveMiddlewareRewrite('/shop/order-complete/documents/slip', 'admin'),
      null,
    );
    assert.equal(
      resolveMiddlewareRewrite(
        '/shop/order-complete/documents/receipt',
        'admin',
      ),
      null,
    );
    assert.equal(
      resolveMiddlewareRewrite(
        '/shop/order-complete/documents/invoice',
        'admin',
      ),
      '/resolve/cms-not-found',
    );
    assert.equal(
      resolveMiddlewareRewrite('/shop/order-complete/extra', 'admin'),
      '/resolve/cms-not-found',
    );
  });

  /** 会員注文の帳票サブルートは通し、不正は欠け届け先へ */
  it('passes member order document paths and rejects invalid ones', () => {
    assert.equal(
      resolveMiddlewareRewrite('/shop/orders/ORD-1/documents/slip', 'admin'),
      null,
    );
    assert.equal(
      resolveMiddlewareRewrite('/shop/orders/ORD-1/documents/receipt', 'admin'),
      null,
    );
    assert.equal(
      resolveMiddlewareRewrite('/shop/orders/ORD-1/documents/invoice', 'admin'),
      '/resolve/cms-not-found',
    );
    assert.equal(
      resolveMiddlewareRewrite('/shop/orders/ORD-1/extra', 'admin'),
      '/resolve/cms-not-found',
    );
  });

  /** ゲスト継続ユニーク領収は通し、トークン無し・余分は欠け届け先へ */
  it('passes guest receipt token paths and rejects invalid ones', () => {
    assert.equal(
      resolveMiddlewareRewrite('/shop/receipts/tok-abc', 'admin'),
      null,
    );
    assert.equal(
      resolveMiddlewareRewrite('/shop/receipts', 'admin'),
      '/resolve/cms-not-found',
    );
    assert.equal(
      resolveMiddlewareRewrite('/shop/receipts/tok-abc/extra', 'admin'),
      '/resolve/cms-not-found',
    );
  });
});

describe('admin middleware rewrite (path edges)', () => {
  /**
   * storage-admin は管理パスとして rewrite する（matcher 前方一致で落ちていた回帰）
   */
  it('rewrites storage-admin admin path to internal /admin', () => {
    assert.equal(
      resolveMiddlewareRewrite('/storage-admin/dashboard', 'storage-admin'),
      '/admin/dashboard',
    );
    assert.equal(
      resolveMiddlewareRewrite('/storage-admin', 'storage-admin'),
      '/admin',
    );
  });

  /** apiary / storage-guide は公開 slug として resolve する */
  it('rewrites public slugs that share prefixes with proxy segments', () => {
    assert.equal(
      resolveMiddlewareRewrite('/apiary', 'admin'),
      '/resolve/apiary',
    );
    assert.equal(
      resolveMiddlewareRewrite('/storage-guide', 'admin'),
      '/resolve/storage-guide',
    );
  });

  /** SHOCOTTE_ADMIN_PATH 未設定時は admin */
  it('configuredAdminPathForTest falls back to admin', () => {
    const previous = process.env.SHOCOTTE_ADMIN_PATH;
    delete process.env.SHOCOTTE_ADMIN_PATH;
    assert.equal(configuredAdminPathForTest(), 'admin');
    process.env.SHOCOTTE_ADMIN_PATH = previous;
  });
});
