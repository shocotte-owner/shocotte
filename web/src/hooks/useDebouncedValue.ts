import { useEffect, useState } from 'react';

/**
 * 値の変更を指定ミリ秒遅延して反映する（検索入力の debounce 用）
 *
 * @param value   入力値
 * @param delayMs 遅延（ミリ秒）
 */
export function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const id = window.setTimeout(() => setDebounced(value), delayMs);
    return () => window.clearTimeout(id);
  }, [value, delayMs]);

  return debounced;
}
