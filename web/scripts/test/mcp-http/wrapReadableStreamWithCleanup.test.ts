/**
 * MCP 応答ストリームの切断契約
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { wrapReadableStreamWithCleanup } from '../../mcp-http/wrapReadableStreamWithCleanup';

/**
 * 未処理拒否を集めて関数を実行する
 *
 * @param run 実行する処理
 */
async function withUnhandledRejections(
  run: () => Promise<void>,
): Promise<unknown[]> {
  const reasons: unknown[] = [];
  const onRejection = (reason: unknown): void => {
    reasons.push(reason);
  };
  process.on('unhandledRejection', onRejection);
  try {
    await run();
    await new Promise((resolve) => {
      setImmediate(resolve);
    });
  } finally {
    process.off('unhandledRejection', onRejection);
  }

  return reasons;
}

/**
 * 1 チャンクのあと開いたままになる元ストリーム
 */
function hangingSource(): {
  stream: ReadableStream<Uint8Array>;
  cancelCount: () => number;
  cancelReason: () => unknown;
} {
  let cancelCount = 0;
  let cancelReason: unknown;
  const stream = new ReadableStream<Uint8Array>({
    /** 1 バイトだけ出して開いたままにする */
    start(controller) {
      controller.enqueue(new Uint8Array([7]));
    },
    /** キャンセル回数と理由を残す */
    cancel(reason) {
      cancelCount += 1;
      cancelReason = reason;
    },
  });

  return {
    stream,
    cancelCount: () => cancelCount,
    cancelReason: () => cancelReason,
  };
}

describe('wrapReadableStreamWithCleanup', () => {
  /** 読み取りでロックしたあと切断しても元ストリームが閉じる */
  it('読み取り中の切断で元ストリームを閉じ、未処理拒否を出さない', async () => {
    const source = hangingSource();
    let cleanupCount = 0;
    const wrapped = wrapReadableStreamWithCleanup(source.stream, async () => {
      cleanupCount += 1;
    });
    const reader = wrapped.getReader();
    const first = await reader.read();

    const reasons = await withUnhandledRejections(async () => {
      await reader.cancel('disconnect');
    });

    assert.equal(first.done, false);
    assert.deepEqual(first.value, new Uint8Array([7]));
    assert.deepEqual(reasons, []);
    assert.equal(source.cancelCount(), 1);
    assert.equal(source.cancelReason(), 'disconnect');
    assert.equal(cleanupCount, 1);
  });

  /** start がロックした直後、consumer が読む前の切断 */
  it('読み始める前の切断でも元ストリームを閉じる', async () => {
    const source = hangingSource();
    let cleanupCount = 0;
    const wrapped = wrapReadableStreamWithCleanup(source.stream, async () => {
      cleanupCount += 1;
    });

    const reasons = await withUnhandledRejections(async () => {
      await wrapped.cancel('early-disconnect');
    });

    assert.deepEqual(reasons, []);
    assert.equal(source.cancelCount(), 1);
    assert.equal(source.cancelReason(), 'early-disconnect');
    assert.equal(cleanupCount, 1);
  });
});

describe('wrapReadableStreamWithCleanup completion', () => {
  /** 通常終了はチャンクを渡し、元の cancel は呼ばない */
  it('通常終了はチャンクを転送し、元ストリームの cancel は呼ばない', async () => {
    let sourceCancelCount = 0;
    let cleanupCount = 0;
    const source = new ReadableStream<Uint8Array>({
      /** 2 チャンクで閉じる */
      start(controller) {
        controller.enqueue(new Uint8Array([1]));
        controller.enqueue(new Uint8Array([2]));
        controller.close();
      },
      /** 通常終了では呼ばれない */
      cancel() {
        sourceCancelCount += 1;
      },
    });
    const wrapped = wrapReadableStreamWithCleanup(source, async () => {
      cleanupCount += 1;
    });
    const reader = wrapped.getReader();
    const chunks: number[] = [];

    const reasons = await withUnhandledRejections(async () => {
      while (true) {
        const next = await reader.read();
        if (next.done) {
          break;
        }
        chunks.push(...next.value);
      }
    });

    assert.deepEqual(reasons, []);
    assert.deepEqual(chunks, [1, 2]);
    assert.equal(sourceCancelCount, 0);
    assert.equal(cleanupCount, 1);
  });

  /** 元の cancel が失敗しても切断の未処理拒否にしない */
  it('元ストリームの cancel が失敗しても未処理拒否にせず cleanup する', async () => {
    let cancelCount = 0;
    let cleanupCount = 0;
    const source = new ReadableStream<Uint8Array>({
      /** 開いたままにする */
      start(controller) {
        controller.enqueue(new Uint8Array([1]));
      },
      /** 切断処理の失敗 */
      cancel() {
        cancelCount += 1;
        throw new Error('cancel failed');
      },
    });
    const wrapped = wrapReadableStreamWithCleanup(source, async () => {
      cleanupCount += 1;
    });

    const reasons = await withUnhandledRejections(async () => {
      await wrapped.cancel('disconnect');
    });

    assert.deepEqual(reasons, []);
    assert.equal(cancelCount, 1);
    assert.equal(cleanupCount, 1);
  });

  /** 元ストリームのエラーでも cleanup は一度 */
  it('元ストリームのエラーを転送し、cleanup は一度だけ', async () => {
    let cleanupCount = 0;
    const source = new ReadableStream<Uint8Array>({
      /** 読み取り前に失敗させる */
      start(controller) {
        controller.error(new Error('source failed'));
      },
    });
    const wrapped = wrapReadableStreamWithCleanup(source, async () => {
      cleanupCount += 1;
    });
    const reader = wrapped.getReader();

    const reasons = await withUnhandledRejections(async () => {
      await assert.rejects(reader.read(), /source failed/);
    });

    assert.deepEqual(reasons, []);
    assert.equal(cleanupCount, 1);
  });
});
