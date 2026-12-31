import { formatOrderDocumentPersonName } from '@/modules/ec/formatOrderDocumentPersonName';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

describe('formatOrderDocumentPersonName', () => {
  /** ja では様を付ける */
  it('appends 様 for ja', () => {
    assert.equal(formatOrderDocumentPersonName('デモ太郎', 'ja'), 'デモ太郎様');
  });

  /** 既に様・さまがあれば二重にしない */
  it('does not double honorific', () => {
    assert.equal(
      formatOrderDocumentPersonName('デモ太郎様', 'ja'),
      'デモ太郎様',
    );
    assert.equal(
      formatOrderDocumentPersonName('デモ太郎さま', 'ja'),
      'デモ太郎さま',
    );
  });

  /** en では付けない */
  it('does not append for en', () => {
    assert.equal(formatOrderDocumentPersonName('Demo Taro', 'en'), 'Demo Taro');
  });

  /** 空・null は null */
  it('returns null for empty', () => {
    assert.equal(formatOrderDocumentPersonName(null, 'ja'), null);
    assert.equal(formatOrderDocumentPersonName('  ', 'ja'), null);
  });
});
