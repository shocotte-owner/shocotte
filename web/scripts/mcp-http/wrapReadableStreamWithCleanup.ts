/**
 * 転送中の読み取り状態
 */
type WrappedStreamRead = {
  reader: ReadableStreamDefaultReader<Uint8Array> | null;
  cancelled: boolean;
  cleanupStarted: boolean;
};

/**
 * 元ストリームを転送し、終了または切断のあと cleanup を一度だけ実行する
 *
 * 読み取りでロックしたストリームへ body.cancel を呼ぶと拒否され、元は閉じない
 * 切断は reader.cancel で元ストリームを閉じる
 *
 * @param body 元ストリーム
 * @param cleanup 終了時コールバック
 */
export function wrapReadableStreamWithCleanup(
  body: ReadableStream<Uint8Array>,
  cleanup: () => Promise<void>,
): ReadableStream<Uint8Array> {
  const read: WrappedStreamRead = {
    reader: null,
    cancelled: false,
    cleanupStarted: false,
  };

  return new ReadableStream<Uint8Array>({
    /** 元ストリームの読み取りを開始する */
    start(controller) {
      read.reader = body.getReader();
      void pumpWrappedStream(controller, read, cleanup);
    },
    /** 切断時にロック中の reader から元ストリームを閉じる */
    cancel(reason) {
      read.cancelled = true;
      return cancelWrappedSource(body, read, reason).finally(() =>
        settleWrappedCleanup(read, cleanup),
      );
    },
  });
}

/**
 * 元ストリームのチャンクを出力へ転送する
 *
 * @param controller 出力コントローラ
 * @param read 読み取り状態
 * @param cleanup 終了時コールバック
 */
async function pumpWrappedStream(
  controller: ReadableStreamDefaultController<Uint8Array>,
  read: WrappedStreamRead,
  cleanup: () => Promise<void>,
): Promise<void> {
  const reader = read.reader;
  if (reader === null) {
    return;
  }

  try {
    await transferChunks(controller, reader, read);
  } catch (error) {
    forwardStreamError(controller, read, error);
  } finally {
    await settleWrappedCleanup(read, cleanup);
  }
}

/**
 * ロック済みなら reader から、未ロックなら body からキャンセルする
 *
 * @param body 元ストリーム
 * @param read 読み取り状態
 * @param reason キャンセル理由
 */
async function cancelWrappedSource(
  body: ReadableStream<Uint8Array>,
  read: WrappedStreamRead,
  reason: unknown,
): Promise<void> {
  try {
    if (read.reader === null) {
      await body.cancel(reason);
      return;
    }

    await read.reader.cancel(reason);
  } catch {
    return;
  }
}

/**
 * 読み取り結果を出力へ載せる
 *
 * @param controller 出力コントローラ
 * @param reader 元ストリームの reader
 * @param read 読み取り状態
 */
async function transferChunks(
  controller: ReadableStreamDefaultController<Uint8Array>,
  reader: ReadableStreamDefaultReader<Uint8Array>,
  read: WrappedStreamRead,
): Promise<void> {
  while (!read.cancelled) {
    const next = await reader.read();
    if (read.cancelled || next.done) {
      closeControllerIfOpen(controller, read, next.done);
      return;
    }

    enqueueChunk(controller, read, next.value);
  }
}

/**
 * 通常終了のときだけ出力を閉じる
 *
 * @param controller 出力コントローラ
 * @param read 読み取り状態
 * @param done 元ストリームが終わったか
 */
function closeControllerIfOpen(
  controller: ReadableStreamDefaultController<Uint8Array>,
  read: WrappedStreamRead,
  done: boolean,
): void {
  if (!done || read.cancelled) {
    return;
  }

  try {
    controller.close();
  } catch (error) {
    forwardStreamError(controller, read, error);
  }
}

/**
 * チャンクを出力へ載せる
 *
 * @param controller 出力コントローラ
 * @param read 読み取り状態
 * @param value チャンク
 */
function enqueueChunk(
  controller: ReadableStreamDefaultController<Uint8Array>,
  read: WrappedStreamRead,
  value: Uint8Array,
): void {
  if (read.cancelled) {
    return;
  }

  try {
    controller.enqueue(value);
  } catch (error) {
    forwardStreamError(controller, read, error);
  }
}

/**
 * 切断後でなければ出力をエラーで閉じる
 *
 * @param controller 出力コントローラ
 * @param read 読み取り状態
 * @param error 転送エラー
 */
function forwardStreamError(
  controller: ReadableStreamDefaultController<Uint8Array>,
  read: WrappedStreamRead,
  error: unknown,
): void {
  if (read.cancelled) {
    return;
  }

  try {
    controller.error(error);
  } catch (controllerError) {
    void controllerError;
  }
}

/**
 * cleanup を一度だけ実行する
 *
 * @param read 読み取り状態
 * @param cleanup 終了時コールバック
 */
async function settleWrappedCleanup(
  read: WrappedStreamRead,
  cleanup: () => Promise<void>,
): Promise<void> {
  if (read.cleanupStarted) {
    return;
  }

  read.cleanupStarted = true;

  try {
    await cleanup();
  } catch {
    return;
  }
}
