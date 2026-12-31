import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  isPickerDateDisabled,
  mergeDatePickerDisabled,
} from '@/lib/datePickerBounds';

describe('datePickerBounds (KB-067)', () => {
  const from = new Date(2026, 8, 10);
  const mid = new Date(2026, 8, 15);
  const to = new Date(2026, 8, 20);

  /** 境界指定が無ければ日付を無効化しない */
  it('does not disable days when there is no preset or bound', () => {
    assert.equal(
      isPickerDateDisabled(mid, mergeDatePickerDisabled(undefined)),
      false,
    );
  });

  /** 開始日選択では終了日より後を無効化する */
  it('blocks days after to on the from picker', () => {
    const disabled = mergeDatePickerDisabled(
      undefined,
      undefined,
      '2026-09-20',
    );
    assert.equal(isPickerDateDisabled(to, disabled), false);
    assert.equal(isPickerDateDisabled(new Date(2026, 8, 21), disabled), true);
    assert.equal(isPickerDateDisabled(from, disabled), false);
  });

  /** 終了日選択では開始日より前を無効化する */
  it('blocks days before from on the to picker', () => {
    const disabled = mergeDatePickerDisabled(
      undefined,
      '2026-09-10',
      undefined,
    );
    assert.equal(isPickerDateDisabled(from, disabled), false);
    assert.equal(isPickerDateDisabled(new Date(2026, 8, 9), disabled), true);
    assert.equal(isPickerDateDisabled(to, disabled), false);
  });

  /** 公開日の過去制限と終了日上限を併用する */
  it('keeps publish before-today together with a to bound', () => {
    const today = new Date(2026, 8, 15);
    const disabled = mergeDatePickerDisabled(
      { before: today },
      undefined,
      '2026-09-20',
    );
    assert.equal(isPickerDateDisabled(new Date(2026, 8, 14), disabled), true);
    assert.equal(isPickerDateDisabled(today, disabled), false);
    assert.equal(isPickerDateDisabled(new Date(2026, 8, 21), disabled), true);
  });
});
