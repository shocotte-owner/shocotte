import { AdminInput } from '@/components/admin/ui';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { apiGet } from '@/lib/browserClient';
import { withListQuery } from '@/lib/pagination';
import {
  useEffect,
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type CompositionEvent,
  type Dispatch,
  type MutableRefObject,
  type SetStateAction,
} from 'react';

const SEARCH_DEBOUNCE_MS = 300;

/** 実行者サジェスト候補 */
export type ActivityCauserOption = {
  id: number;
  name: string;
};

/**
 * 名前部分一致の候補を取得する
 *
 * @param q 検索語
 */
async function fetchCauserSuggestions(
  q: string,
): Promise<ActivityCauserOption[]> {
  return apiGet<ActivityCauserOption[]>(
    withListQuery('/admin/activity/causers', { q }),
  );
}

/**
 * 変換確定後の検索語から候補を取る
 *
 * @param searchQ      遅延済み入力
 * @param draft        いまの入力
 * @param pickedName   確定済み表示名
 * @param composingRef IME 変換中フラグ
 */
function useCauserSuggestions(
  searchQ: string,
  draft: string,
  pickedName: string,
  composingRef: MutableRefObject<boolean>,
): ActivityCauserOption[] {
  const [options, setOptions] = useState<ActivityCauserOption[]>([]);

  useEffect(() => {
    if (composingRef.current) {
      return;
    }
    const q = searchQ.trim();
    if (q === '' || q === pickedName || draft === pickedName) {
      setOptions([]);
      return;
    }

    let cancelled = false;

    /** 名前部分一致の候補を取得する */
    async function loadSuggestions() {
      try {
        const rows = await fetchCauserSuggestions(q);
        if (!cancelled) {
          setOptions(rows);
        }
      } catch {
        if (!cancelled) {
          setOptions([]);
        }
      }
    }

    void loadSuggestions();

    return () => {
      cancelled = true;
    };
  }, [composingRef, draft, pickedName, searchQ]);

  return options;
}

/**
 * 確定済み実行者を、入力が変わったら外す
 *
 * @param next           新しい入力
 * @param causer         確定済み ID
 * @param pickedName     確定済み表示名
 * @param onCauserChange ID 変更
 * @param setPickedName  表示名
 */
function clearCauserIfDraftChanged(
  next: string,
  causer: string,
  pickedName: string,
  onCauserChange: (causer: string) => void,
  setPickedName: Dispatch<SetStateAction<string>>,
): void {
  if (causer !== '' && next !== pickedName) {
    onCauserChange('');
    setPickedName('');
  }
}

/** 候補リスト */
function CauserSuggestionList({
  listId,
  causer,
  options,
  onPick,
}: {
  listId: string;
  causer: string;
  options: ActivityCauserOption[];
  onPick: (option: ActivityCauserOption) => void;
}) {
  return (
    <ul
      id={listId}
      role='listbox'
      className='absolute z-20 mt-1 max-h-60 w-full overflow-auto rounded border border-slate-300 bg-white py-1 shadow-lg'
    >
      {options.map((option) => (
        <li
          key={option.id}
          role='option'
          aria-selected={causer === String(option.id)}
        >
          <button
            type='button'
            className='w-full px-3 py-1.5 text-left text-sm text-slate-900 hover:bg-slate-100'
            onMouseDown={(e) => {
              e.preventDefault();
              onPick(option);
            }}
          >
            {option.name}
          </button>
        </li>
      ))}
    </ul>
  );
}

/** 操作履歴の実行者サジェスト */
export function AdminActivityCauserSuggest({
  id,
  causer,
  onCauserChange,
  placeholder,
}: {
  id: string;
  causer: string;
  onCauserChange: (causer: string) => void;
  placeholder: string;
}) {
  const listId = useId();
  const composingRef = useRef(false);
  const [draft, setDraft] = useState('');
  const [pickedName, setPickedName] = useState('');
  const searchQ = useDebouncedValue(draft, SEARCH_DEBOUNCE_MS);
  const options = useCauserSuggestions(
    searchQ,
    draft,
    pickedName,
    composingRef,
  );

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
    clearCauserIfDraftChanged(
      next,
      causer,
      pickedName,
      onCauserChange,
      setPickedName,
    );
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
    clearCauserIfDraftChanged(
      next,
      causer,
      pickedName,
      onCauserChange,
      setPickedName,
    );
  }

  /** 候補を選んで実行者 ID を確定する */
  function pickCauser(option: ActivityCauserOption) {
    setDraft(option.name);
    setPickedName(option.name);
    onCauserChange(String(option.id));
  }

  return (
    <div className='relative'>
      <AdminInput
        id={id}
        type='search'
        role='combobox'
        autoComplete='off'
        aria-autocomplete='list'
        aria-expanded={options.length > 0}
        aria-controls={listId}
        value={draft}
        onChange={handleChange}
        onCompositionStart={handleCompositionStart}
        onCompositionEnd={handleCompositionEnd}
        placeholder={placeholder}
        className='mt-1'
      />
      {options.length > 0 ? (
        <CauserSuggestionList
          listId={listId}
          causer={causer}
          options={options}
          onPick={pickCauser}
        />
      ) : null}
    </div>
  );
}
