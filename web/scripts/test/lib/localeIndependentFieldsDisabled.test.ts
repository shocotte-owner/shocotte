/**
 * locale 非依存フィールド disabled 判定
 */
import { localeIndependentFieldsDisabled } from '@/lib/localeIndependentFieldsDisabled';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

describe('localeIndependentFieldsDisabled', () => {
  /** 主言語編集時は非依存欄も編集可 */
  it('keeps fields editable on primary locale', () => {
    assert.equal(
      localeIndependentFieldsDisabled({
        showSwitcher: true,
        editLocale: 'ja',
        primaryLocale: 'ja',
      }),
      false,
    );
  });

  /** 非主言語編集時は非依存欄を無効化 */
  it('disables when editing a non-primary locale', () => {
    assert.equal(
      localeIndependentFieldsDisabled({
        showSwitcher: true,
        editLocale: 'en',
        primaryLocale: 'ja',
      }),
      true,
    );
  });

  /** スイッチャー非表示時は無効化しない */
  it('does not disable when switcher is hidden', () => {
    assert.equal(
      localeIndependentFieldsDisabled({
        showSwitcher: false,
        editLocale: 'en',
        primaryLocale: 'ja',
      }),
      false,
    );
  });

  /** 保存中は主言語でも無効化 */
  it('disables while busy even on primary', () => {
    assert.equal(
      localeIndependentFieldsDisabled({
        busy: true,
        showSwitcher: true,
        editLocale: 'ja',
        primaryLocale: 'ja',
      }),
      true,
    );
  });
});
