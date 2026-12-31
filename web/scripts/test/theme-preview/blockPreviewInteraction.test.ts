import {
  blockPreviewInteraction,
  shouldBlockPreviewKeydown,
} from '@/lib/themePreview/blockPreviewInteraction';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

/**
 * preventDefault / stopPropagation を記録するイベント
 */
function cancellableEvent() {
  let defaultPrevented = false;
  let propagationStopped = false;

  return {
    get defaultPrevented() {
      return defaultPrevented;
    },
    get propagationStopped() {
      return propagationStopped;
    },
    preventDefault() {
      defaultPrevented = true;
    },
    stopPropagation() {
      propagationStopped = true;
    },
  };
}

/**
 * キー判定用の最小イベント
 *
 * @param key キー
 * @param closestResult closest の戻り（null なら非起動要素）
 */
function keydownEvent(
  key: string,
  closestResult: object | null,
): KeyboardEvent {
  return {
    key,
    target: {
      closest() {
        return closestResult;
      },
    },
  } as unknown as KeyboardEvent;
}

describe('themePreview/blockPreviewInteraction', () => {
  /** 既定動作と伝播を止める */
  it('cancels default and stops propagation', () => {
    const event = cancellableEvent();
    blockPreviewInteraction(event as unknown as Event);

    assert.equal(event.defaultPrevented, true);
    assert.equal(event.propagationStopped, true);
  });

  /** Enter でリンクを起動しない */
  it('treats Enter on an activatable target as blocked', () => {
    assert.equal(shouldBlockPreviewKeydown(keydownEvent('Enter', {})), true);
  });

  /** Space でボタンを起動しない */
  it('treats Space on an activatable target as blocked', () => {
    assert.equal(shouldBlockPreviewKeydown(keydownEvent(' ', {})), true);
  });

  /** 通常のキーは止めない */
  it('does not treat a letter key as blocked', () => {
    assert.equal(shouldBlockPreviewKeydown(keydownEvent('a', {})), false);
  });

  /** 本文の Enter は止めない */
  it('does not treat Enter on a non-activatable target as blocked', () => {
    assert.equal(shouldBlockPreviewKeydown(keydownEvent('Enter', null)), false);
  });

  /** closest が無い対象は止めない */
  it('does not treat a target without closest as blocked', () => {
    assert.equal(
      shouldBlockPreviewKeydown({
        key: 'Enter',
        target: {},
      } as KeyboardEvent),
      false,
    );
  });
});
