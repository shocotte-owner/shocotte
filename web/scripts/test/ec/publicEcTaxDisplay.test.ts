/**
 * 公開注文の行金額と税の表示名
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  publicEcLineAmount,
  publicEcTaxLabel,
  publicEcTaxRowLabel,
} from '@/lib/publicEcTaxDisplay';

describe('publicEcLineAmount', () => {
  /** 内税の行は登録価格のまま */
  it('keeps the registered price when tax is included', () => {
    assert.equal(publicEcLineAmount('inclusive', 398000, 36182), 398000);
  });

  /** 外税の行は税を足す */
  it('adds tax when tax is excluded', () => {
    assert.equal(publicEcLineAmount('exclusive', 398000, 39800), 437800);
  });
});

describe('publicEcTaxLabel', () => {
  const t = (key: string) => key;

  /** 内税と外税で行の名前が分かれる */
  it('uses a different label for each tax mode', () => {
    assert.equal(publicEcTaxLabel('inclusive', t), 'ui.ec.itemsTaxInclusive');
    assert.equal(publicEcTaxLabel('exclusive', t), 'ui.ec.itemsTaxExclusive');
  });
});

describe('publicEcTaxRowLabel', () => {
  const t = (key: string) => key;
  const digital = { fulfillmentType: 'digital' };
  const physical = { fulfillmentType: 'physical' };

  /** 全ての行が不課税のときだけ不課税の文言にする */
  it('uses the outside-scope label only when every line is untaxed', () => {
    assert.equal(
      publicEcTaxRowLabel('inclusive', 'outside_scope', [digital], t),
      'ui.ec.taxOutsideScope',
    );
    assert.equal(
      publicEcTaxRowLabel('exclusive', 'outside_scope', [digital, digital], t),
      'ui.ec.taxOutsideScope',
    );
  });

  /** 物販が混ざる・国内・空のカートは現行の見出しのまま */
  it('keeps the tax mode label for mixed, domestic or empty lines', () => {
    assert.equal(
      publicEcTaxRowLabel('inclusive', 'outside_scope', [digital, physical], t),
      'ui.ec.itemsTaxInclusive',
    );
    assert.equal(
      publicEcTaxRowLabel('exclusive', 'domestic', [digital], t),
      'ui.ec.itemsTaxExclusive',
    );
    assert.equal(
      publicEcTaxRowLabel('inclusive', 'outside_scope', [], t),
      'ui.ec.itemsTaxInclusive',
    );
    assert.equal(
      publicEcTaxRowLabel('inclusive', undefined, [digital], t),
      'ui.ec.itemsTaxInclusive',
    );
  });
});
