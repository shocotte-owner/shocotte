import { AdminInput } from '@/components/admin/ui';
import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type CompositionEvent,
} from 'react';

/**
 * 管理一覧の検索欄
 *
 * IME 変換中は親へ値を渡さず、変換確定後に確定する（URL 連動の破壊を防ぐ）
 */
export function AdminListSearchInput({
  id,
  value,
  onValueChange,
  placeholder,
  className,
  disabled = false,
}: {
  id: string;
  value: string;
  onValueChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
}) {
  const [draft, setDraft] = useState(value);
  const composingRef = useRef(false);

  useEffect(() => {
    if (!composingRef.current) {
      setDraft(value);
    }
  }, [value]);

  /** 入力変更。変換中は draft のみ更新する */
  function handleChange(e: ChangeEvent<HTMLInputElement>) {
    const next = e.target.value;
    setDraft(next);
    const native = e.nativeEvent;
    if (
      composingRef.current ||
      ('isComposing' in native && native.isComposing)
    ) {
      return;
    }
    onValueChange(next);
  }

  /** IME 変換開始 */
  function handleCompositionStart() {
    composingRef.current = true;
  }

  /** IME 変換確定 */
  function handleCompositionEnd(e: CompositionEvent<HTMLInputElement>) {
    composingRef.current = false;
    const next = e.currentTarget.value;
    setDraft(next);
    onValueChange(next);
  }

  return (
    <AdminInput
      id={id}
      type='search'
      value={draft}
      onChange={handleChange}
      onCompositionStart={handleCompositionStart}
      onCompositionEnd={handleCompositionEnd}
      placeholder={placeholder}
      className={className}
      disabled={disabled}
    />
  );
}
