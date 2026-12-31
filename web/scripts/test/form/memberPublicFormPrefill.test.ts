import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { memberPublicFormPrefill } from '@/lib/memberPublicFormPrefill';
import type { FormPartWire } from '@/lib/types';

const contactParts: FormPartWire[] = [
  {
    fieldKey: 'name',
    partType: 'input_text',
    label: '氏名',
    required: true,
    options: null,
  },
  {
    fieldKey: 'email',
    partType: 'input_email',
    label: 'メール',
    required: true,
    options: null,
  },
  {
    fieldKey: 'message',
    partType: 'textarea',
    label: '内容',
    required: true,
    options: null,
  },
];

describe('memberPublicFormPrefill', () => {
  /** 氏名とメールの空欄へ会員情報を入れる */
  it('fills empty name and email', () => {
    const filled = memberPublicFormPrefill(
      contactParts,
      { name: 'デモ太郎', email: 'customer@example.com' },
      {},
    );

    assert.equal(filled.name, 'デモ太郎');
    assert.equal(filled.email, 'customer@example.com');
    assert.equal(filled.message, undefined);
  });

  /** すでに入力がある欄は残す */
  it('keeps a value the visitor already typed', () => {
    const filled = memberPublicFormPrefill(
      contactParts,
      { name: 'デモ太郎', email: 'customer@example.com' },
      { name: '自分で書いた名前' },
    );

    assert.equal(filled.name, '自分で書いた名前');
    assert.equal(filled.email, 'customer@example.com');
  });
});
