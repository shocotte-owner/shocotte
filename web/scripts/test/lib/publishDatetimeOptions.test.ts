import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  clampPublishTime,
  formatTodayIso,
  publishHourOptions,
  publishMinuteOptions,
} from '@/lib/datePickerRange';
import { toDatetimeLocal } from '@/lib/datetimeLocal';

describe('publish datetime options (KB-016)', () => {
  const now = new Date(2026, 8, 10, 22, 44, 0);

  /** 未指定（空）は日付なし扱い — 全日時を返す（セレクト自体は出さない） */
  it('returns full hours when date is empty', () => {
    assert.equal(publishHourOptions('', '00', now).length, 24);
    assert.equal(publishMinuteOptions('', '00', '00', now).length, 60);
  });

  /** 今日より前の保存時刻でも、時・分の候補が空にならない */
  it('keeps saved past hour and minute when editing today', () => {
    const today = formatTodayIso(now);
    const hours = publishHourOptions(today, '20', now);
    const minutes = publishMinuteOptions(today, '20', '44', now);

    assert.ok(hours.includes('20'));
    assert.ok(hours.includes('22'));
    assert.ok(minutes.includes('44'));
    assert.ok(minutes.length >= 1);
  });

  /** 今日の未来側は従来どおり現在以降に絞る */
  it('still filters to current hour onward for new picks today', () => {
    const today = formatTodayIso(now);
    const hours = publishHourOptions(today, '22', now);
    const minutes = publishMinuteOptions(today, '22', '50', now);

    assert.deepEqual(
      hours.filter((h) => Number(h) < 22),
      [],
    );
    assert.ok(minutes.every((m) => Number(m) >= 44));
    assert.ok(minutes.includes('50'));
  });

  /** 別日は全日・全分 */
  it('allows all hours and minutes on a future date', () => {
    assert.equal(publishHourOptions('2026-09-11', '03', now).length, 24);
    assert.equal(
      publishMinuteOptions('2026-09-11', '03', '05', now).length,
      60,
    );
  });

  /** null / 不正な ISO はフォーム空文字（未設定表示） */
  it('toDatetimeLocal maps null and invalid to empty', () => {
    assert.equal(toDatetimeLocal(null), '');
    assert.equal(toDatetimeLocal(undefined), '');
    assert.equal(toDatetimeLocal(''), '');
    assert.equal(toDatetimeLocal('not-a-date'), '');
  });

  /** 選択変更時の丸めは今までどおり */
  it('clampPublishTime bumps past times on today to now', () => {
    const today = formatTodayIso(now);
    assert.equal(clampPublishTime(today, '20:44', now), '22:44');
    assert.equal(clampPublishTime(today, '22:50', now), '22:50');
    assert.equal(clampPublishTime('2026-09-11', '01:00', now), '01:00');
  });
});
