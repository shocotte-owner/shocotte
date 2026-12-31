import { PostalLookupSearchIcon } from '@/modules/ec/PostalLookupSearchIcon';

/**
 * 郵便番号入力と右端の検索アイコン
 *
 * @param postalCode         入力値
 * @param disabled           操作不可
 * @param pending            検索中
 * @param showLookup         検索アイコンを出すか
 * @param lookupLabel        アイコンの aria / title（通常）
 * @param lookupPendingLabel 検索中ラベル
 * @param onPostalCodeChange 値変更
 * @param onLookup           検索実行
 */
export function EcPostalLookupInput({
  postalCode,
  disabled,
  pending,
  showLookup,
  lookupLabel,
  lookupPendingLabel,
  onPostalCodeChange,
  onLookup,
}: {
  postalCode: string;
  disabled: boolean;
  pending: boolean;
  showLookup: boolean;
  lookupLabel: string;
  lookupPendingLabel: string;
  onPostalCodeChange: (value: string) => void;
  onLookup: () => void;
}) {
  const buttonLabel = pending ? lookupPendingLabel : lookupLabel;

  return (
    <div className='relative'>
      <input
        type='text'
        disabled={disabled}
        value={postalCode}
        onChange={(e) => {
          onPostalCodeChange(e.target.value);
        }}
        onKeyDown={(e) => {
          if (e.key !== 'Enter' || !showLookup) {
            return;
          }
          e.preventDefault();
          onLookup();
        }}
        className={`w-full rounded border border-border bg-background py-2 pl-3 ${
          showLookup ? 'pr-10' : 'pr-3'
        }`}
        autoComplete='shipping postal-code'
      />
      {showLookup ? (
        <button
          type='button'
          disabled={disabled || pending || postalCode.trim() === ''}
          onClick={onLookup}
          aria-label={buttonLabel}
          title={buttonLabel}
          className='absolute inset-y-0 right-0 flex w-10 items-center justify-center text-muted hover:text-foreground disabled:opacity-40'
        >
          <PostalLookupSearchIcon />
        </button>
      ) : null}
    </div>
  );
}
