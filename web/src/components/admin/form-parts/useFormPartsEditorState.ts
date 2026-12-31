import {
  createFormPartRowKey,
  shiftAddedIndicesAfterRemove,
  swapAddedIndices,
} from '@/components/admin/form-parts/formPartTypeHelpers';
import type { AdminFormPartWire } from '@/lib/types';
import { useLayoutEffect, useState } from 'react';
import { match } from 'ts-pattern';

/** フォームパーツ行の追加・並び替え・翻訳ドロワー表示インデックス */
export function useFormPartsEditorState(parts: AdminFormPartWire[]) {
  const [addedIndices, setAddedIndices] = useState<Set<number>>(
    () => new Set(),
  );
  const [rowKeys, setRowKeys] = useState<string[]>(() =>
    parts.map(() => createFormPartRowKey()),
  );
  const [translateIndex, setTranslateIndex] = useState<number | null>(null);

  useLayoutEffect(() => {
    setRowKeys((prev) => {
      if (prev.length === parts.length) {
        return prev;
      }
      if (parts.length > prev.length) {
        return [
          ...prev,
          ...Array.from({ length: parts.length - prev.length }, () =>
            createFormPartRowKey(),
          ),
        ];
      }
      return prev.slice(0, parts.length);
    });
  }, [parts.length]);

  /** パーツ行を削除 */
  function removePart(
    index: number,
    onChange: (parts: AdminFormPartWire[]) => void,
  ) {
    onChange(parts.filter((_, i) => i !== index));
    setRowKeys((prev) => prev.filter((_, i) => i !== index));
    setAddedIndices((prev) => shiftAddedIndicesAfterRemove(prev, index));
    if (translateIndex === index) {
      setTranslateIndex(null);
    }
  }

  /** パーツ行を上下に移動 */
  function movePart(
    index: number,
    direction: -1 | 1,
    onChange: (parts: AdminFormPartWire[]) => void,
  ) {
    const next = index + direction;
    if (next < 0 || next >= parts.length) {
      return;
    }
    const copy = [...parts];
    [copy[index], copy[next]] = [copy[next], copy[index]];
    onChange(copy);
    setRowKeys((prev) => {
      const keys = [...prev];
      [keys[index], keys[next]] = [keys[next], keys[index]];
      return keys;
    });
    setAddedIndices((prev) => swapAddedIndices(prev, index, next));
    match(translateIndex)
      .with(index, () => {
        setTranslateIndex(next);
      })
      .with(next, () => {
        setTranslateIndex(index);
      })
      .otherwise(() => undefined);
  }

  /** パーツ行を末尾に追加 */
  function addPart(
    onChange: (parts: AdminFormPartWire[]) => void,
    newPart: AdminFormPartWire,
  ) {
    const newIndex = parts.length;
    setRowKeys((prev) => [...prev, createFormPartRowKey()]);
    onChange([...parts, newPart]);
    setAddedIndices((prev) => new Set([...prev, newIndex]));
  }

  return {
    addedIndices,
    rowKeys,
    translateIndex,
    setTranslateIndex,
    removePart,
    movePart,
    addPart,
  };
}
