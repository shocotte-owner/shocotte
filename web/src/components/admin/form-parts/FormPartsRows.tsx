import { FormPartRow } from '@/components/admin/form-parts/FormPartRow';
import type { AdminFormPartWire } from '@/lib/types';

/** パーツ行一覧 */
export function FormPartsRows({
  parts,
  rowKeys,
  addedIndices,
  fieldErrors,
  onClearFieldError,
  onUpdate,
  onRemove,
  onMove,
  onTranslate,
  emptyLabel,
}: {
  parts: AdminFormPartWire[];
  rowKeys: string[];
  addedIndices: Set<number>;
  fieldErrors: Record<string, string>;
  onClearFieldError?: (key: string) => void;
  onUpdate: (index: number, part: AdminFormPartWire) => void;
  onRemove: (index: number) => void;
  onMove: (index: number, direction: -1 | 1) => void;
  onTranslate: (index: number) => void;
  emptyLabel: string;
}) {
  if (parts.length === 0) {
    return <p className='text-sm text-slate-500'>{emptyLabel}</p>;
  }

  return parts.map((part, index) => (
    <FormPartRow
      key={rowKeys[index] ?? `fp-fallback-${index}`}
      part={part}
      index={index}
      total={parts.length}
      isNewlyAdded={addedIndices.has(index)}
      onChange={(next) => onUpdate(index, next)}
      onRemove={() => onRemove(index)}
      onMoveUp={() => onMove(index, -1)}
      onMoveDown={() => onMove(index, 1)}
      onTranslate={() => onTranslate(index)}
      fieldErrors={fieldErrors}
      onClearFieldError={onClearFieldError}
    />
  ));
}
