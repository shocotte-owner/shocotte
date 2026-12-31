/**
 * 確定ボタン直前の案内と、支払方法の公開文言
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import en from '@/lib/locales/public/en.json';
import ja from '@/lib/locales/public/ja.json';
import { EcCheckoutFormActions } from '@/modules/ec/EcCheckoutFormActions';

describe('checkout final confirmation', () => {
  /** 案内 HTML は注文確定ボタンより前に出る */
  it('renders the notice immediately before the place button', () => {
    const html = renderToStaticMarkup(
      createElement(EcCheckoutFormActions, {
        disabled: false,
        placeLabel: '注文を確定',
        legalNoticeHtml: '<p>案内</p>',
      }),
    );
    const noticeAt = html.indexOf('<p>案内</p>');
    const buttonAt = html.indexOf('注文を確定');

    assert.ok(noticeAt >= 0);
    assert.ok(buttonAt > noticeAt);
  });

  /** 案内が空なら確定ボタンの前に案内ブロックを出さない */
  it('omits the notice when the html is empty', () => {
    const html = renderToStaticMarkup(
      createElement(EcCheckoutFormActions, {
        disabled: false,
        placeLabel: '注文を確定',
        legalNoticeHtml: '',
      }),
    );

    assert.equal(html.includes('<p>'), false);
    assert.ok(html.includes('注文を確定'));
  });

  /** 支払方法の表示名は公開翻訳にある */
  it('has bank transfer labels in public translations', () => {
    assert.equal(ja.ui.ec.paymentMethod, 'お支払い方法');
    assert.equal(ja.ui.ec.checkoutPaymentBankTransfer, '銀行振込');
    assert.equal(en.ui.ec.paymentMethod, 'Payment method');
    assert.equal(en.ui.ec.checkoutPaymentBankTransfer, 'Bank transfer');
  });
});
