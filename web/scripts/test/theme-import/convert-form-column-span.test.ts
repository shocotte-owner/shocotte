import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { convertFormPageHtml } from '../../theme-import/convert-form-page-html';
import { buildFormViewSource } from '../../theme-import/emit-theme-form-view-source';

const pageShell = `<!-- page.form.html -->
<div>
  <h1 data-shocotte-slot="form-title">お問い合わせ</h1>
  <form data-shocotte-slot="form-view" class="space-y-8 border-t border-border pt-8 lg:col-span-8">
    <div data-shocotte-slot="form-part-row" class="grid gap-2 sm:grid-cols-12">
      <label data-shocotte-bind="form.part.label">お名前</label>
      <div data-shocotte-slot="form-part-field" class="sm:col-span-9 h-10"></div>
    </div>
    <button type="submit">送信する</button>
  </form>
</div>`;

describe('theme-import — form column span', () => {
  /** 列指定は枠、h-10 は単行 chrome */
  it('keeps col-span on the field frame and h-10 on single-line chrome', () => {
    const converted = convertFormPageHtml({
      slug: 'e2e-import',
      html: pageShell,
      skipLint: true,
    });
    const formView = converted.formViewJsx ?? '';

    assert.match(formView, /className="sm:col-span-9"/);
    assert.match(formView, /chromeClassName="h-10"/);
    assert.doesNotMatch(formView, /chromeClassName="[^"]*col-span/);
  });

  /** 送信後と空のときも form の列指定を残す */
  it('keeps the form column class on empty and submitted states', () => {
    const converted = convertFormPageHtml({
      slug: 'e2e-import',
      html: pageShell,
      skipLint: true,
    });
    const source = buildFormViewSource(
      'e2e-import',
      converted.formViewJsx ?? '',
    );

    assert.match(source, /lg:col-span-8/);
    const columnFrames = source.match(/lg:col-span-8/g) ?? [];
    assert.ok(columnFrames.length >= 3);
    assert.match(source, /t\('ui\.form\.empty'\)/);
    assert.match(source, /t\('ui\.common\.backToTop'\)/);
    assert.match(source, /usePublicI18n/);
    assert.doesNotMatch(source, /このフォームは項目が設定されていません/);
    assert.doesNotMatch(source, />トップへ戻る</);
  });
});
