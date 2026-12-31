import type { PublicEcPostalAddress } from '@/lib/ecPostalLookup';

/**
 * 郵便番号検索の候補一覧
 *
 * @param candidates 候補
 * @param disabled   操作不可
 * @param pending    検索中
 * @param onSelect   選択
 */
export function EcPostalLookupCandidates({
  candidates,
  disabled,
  pending,
  onSelect,
}: {
  candidates: PublicEcPostalAddress[];
  disabled: boolean;
  pending: boolean;
  onSelect: (address: PublicEcPostalAddress) => void;
}) {
  if (candidates.length === 0) {
    return null;
  }

  return (
    <ul className='space-y-1 rounded border border-border bg-background p-2'>
      {candidates.map((row) => (
        <li key={`${row.postalCode}-${row.addressLine}`}>
          <button
            type='button'
            disabled={disabled || pending}
            onClick={() => {
              onSelect(row);
            }}
            className='w-full rounded px-2 py-1.5 text-left text-sm hover:bg-muted/40 disabled:opacity-50'
          >
            <span className='font-medium tabular-nums'>{row.postalCode}</span>
            <span className='mt-0.5 block text-muted'>{row.addressLine}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
