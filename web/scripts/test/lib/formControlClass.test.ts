import { publicTextareaClass } from '@/components/site/public-form/publicFormHelpers';
import {
  formAccentSubmitClass,
  formBorderButtonClass,
  formControlBorderClass,
  formMutedTextClass,
  formScrollPanelClass,
  resolveAuthInputClassName,
} from '@/lib/formControlClass';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

describe('formControlClass', () => {
  /** 既定の単行入力に slate を付けない */
  it('uses theme tokens on the default input and omits slate', () => {
    const className = resolveAuthInputClassName(undefined, false);
    assert.match(className, /border-border/);
    assert.match(className, /bg-background/);
    assert.doesNotMatch(className, /slate-/);
  });

  /** 検証エラーは赤枠。slate は付けない */
  it('uses red border on error without slate', () => {
    const className = resolveAuthInputClassName(undefined, true);
    assert.match(className, /border-red-500/);
    assert.doesNotMatch(className, /border-border/);
    assert.doesNotMatch(className, /slate-/);
  });

  /** テーマが渡した class は消さない */
  it('keeps a theme-provided input class including slate if passed', () => {
    const className = resolveAuthInputClassName(
      'h-10 rounded-lg border border-slate-300',
      false,
    );
    assert.match(className, /border-slate-300/);
    assert.doesNotMatch(className, /border-border/);
  });

  /** 送信ボタンは accent */
  it('keeps accent on the submit button class', () => {
    assert.match(formAccentSubmitClass, /bg-accent/);
    assert.doesNotMatch(formAccentSubmitClass, /slate-/);
  });

  /** 再送ボタンと規約枠と補助文言に slate を付けない */
  it('uses border and muted tokens on secondary chrome', () => {
    assert.match(formBorderButtonClass, /border-border/);
    assert.doesNotMatch(formBorderButtonClass, /slate-/);
    assert.match(formScrollPanelClass, /border-border/);
    assert.doesNotMatch(formScrollPanelClass, /slate-/);
    assert.match(formMutedTextClass, /text-muted/);
    assert.doesNotMatch(formMutedTextClass, /slate-/);
  });

  /** 公開フォーム textarea も同じ枠トークン */
  it('uses the same border token on the public textarea class', () => {
    assert.equal(formControlBorderClass(false), 'border-border');
    assert.equal(formControlBorderClass(true), 'border-red-500');
    assert.match(publicTextareaClass(false), /border-border/);
    assert.doesNotMatch(publicTextareaClass(false), /slate-/);
  });
});
