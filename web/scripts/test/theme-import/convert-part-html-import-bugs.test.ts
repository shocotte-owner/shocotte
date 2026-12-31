import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { usesSingleLineFormPartChrome } from '@/components/site/public-form/publicFormHelpers';
import type { FormPartType, FormPartWire } from '@/lib/types';
import { convertFormPageHtml } from '../../theme-import/convert-form-page-html';
import { readThemeImportFixturePath } from '../helpers/theme-import-fixtures';

/**
 * テスト用の最小フォームパーツ
 *
 * @param partType パーツ種別
 */
function testFormPart(partType: FormPartType): FormPartWire {
  return {
    fieldKey: 'field',
    partType,
    label: 'label',
    required: false,
    options: null,
  };
}

describe('theme-import/convert-part-html — import regressions', () => {
  /** テーマ側 form.part.label があるときフィールド見出しは出さない */
  it('hides PublicFormPartField labels when the row template already binds form.part.label', () => {
    const html = readThemeImportFixturePath('valid/page.form.html');
    const converted = convertFormPageHtml({
      slug: 'e2e-import',
      html,
    });

    assert.match(converted.formViewJsx ?? '', /hideLabel/);
    assert.match(
      converted.formViewJsx ?? '',
      /htmlFor=\{`field-\$\{part\.fieldKey}`}/,
    );
  });

  /** 1 行テンプレの h-10 枠は単行 chrome に畳み、全フィールドを囲まない */
  it('does not wrap every form part in the single-line placeholder chrome', () => {
    const html = `<!-- page.form.html -->
<div class="mx-auto max-w-2xl">
  <h1>お問い合わせ</h1>
  <div data-shocotte-slot="form-intro"></div>
  <form data-shocotte-slot="form-view" class="space-y-6">
    <div data-shocotte-slot="form-part-row" class="space-y-2">
      <label data-shocotte-bind="form.part.label">お名前</label>
      <div class="h-10 rounded-lg border border-border bg-background">
        <div data-shocotte-slot="form-part-field"></div>
      </div>
    </div>
    <button type="submit">送信する</button>
  </form>
</div>`;
    const converted = convertFormPageHtml({
      slug: 'corp',
      html,
      skipLint: true,
    });
    const formView = converted.formViewJsx ?? '';

    assert.match(
      formView,
      /chromeClassName="h-10 rounded-lg border border-border bg-background"/,
    );
    assert.doesNotMatch(
      formView,
      /className="h-10 rounded-lg border border-border bg-background"[\s\S]*PublicFormPartField/,
    );
  });

  /** textarea / checkbox / radio には単行枠を使わない */
  it('does not apply single-line chrome to textarea checkbox or radio', () => {
    assert.equal(
      usesSingleLineFormPartChrome(testFormPart('input_text')),
      true,
    );
    assert.equal(
      usesSingleLineFormPartChrome(testFormPart('input_email')),
      true,
    );
    assert.equal(usesSingleLineFormPartChrome(testFormPart('textarea')), false);
    assert.equal(usesSingleLineFormPartChrome(testFormPart('checkbox')), false);
    assert.equal(usesSingleLineFormPartChrome(testFormPart('radio')), false);
  });
});
