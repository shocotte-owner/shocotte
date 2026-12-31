import { formPartFieldError, settingFieldError } from '@/lib/validationErrors';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

describe('settingFieldError', () => {
  /** 422 は settings.siteName。変換しない */
  it('reads settings.siteName as-is', () => {
    assert.equal(
      settingFieldError({ 'settings.siteName': 'required' }, 'siteName'),
      'required',
    );
  });

  /** snake の一覧 key では settings.siteName を引かない（回帰） */
  it('does not map snake setting keys to Wire', () => {
    assert.equal(
      settingFieldError({ 'settings.siteName': 'required' }, 'site_name'),
      undefined,
    );
  });
});

describe('formPartFieldError', () => {
  /** camel の 422 キーだけを見る */
  it('reads formParts.0.fieldKey', () => {
    assert.equal(
      formPartFieldError({ 'formParts.0.fieldKey': 'required' }, 0, 'fieldKey'),
      'required',
    );
  });

  /** snake の 422 キーは見ない（回帰） */
  it('does not read form_parts.0.fieldKey', () => {
    assert.equal(
      formPartFieldError({ 'form_parts.0.fieldKey': 'legacy' }, 0, 'fieldKey'),
      undefined,
    );
  });
});
