import {
  migrateFormPartMapsFieldKey,
  setFormPartLabelValue,
  setFormPartOptionsValue,
  type FormPartTranslatableMaps,
} from '@/components/admin/page-form/pageFormTranslatable';
import type { PageFormValues } from '@/components/admin/page-form/pageFormTypes';
import type { AdminFormPartWire } from '@/lib/types';

/** パーツ 1 行の更新をマップと表示列へ反映 */
export function applyPageFormPartRowChange(options: {
  index: number;
  part: AdminFormPartWire;
  values: PageFormValues;
  formPartMaps: FormPartTranslatableMaps;
  editLocale: string;
  setFormPartMaps: (
    updater: (prev: FormPartTranslatableMaps) => FormPartTranslatableMaps,
  ) => void;
  setValues: (updater: (prev: PageFormValues) => PageFormValues) => void;
  applyMapsToValues: (
    prev: PageFormValues,
    maps: FormPartTranslatableMaps,
  ) => PageFormValues;
  clearFieldError: (key: string) => void;
  onPartsListChange: (
    parts: AdminFormPartWire[],
    setValues: (updater: (prev: PageFormValues) => PageFormValues) => void,
  ) => void;
}): void {
  const previous = options.values.formParts[options.index];
  if (!previous) {
    options.onPartsListChange(
      options.values.formParts.map((p, i) =>
        i === options.index ? options.part : p,
      ),
      options.setValues,
    );
    return;
  }

  let nextMaps = options.formPartMaps;
  if (previous.fieldKey !== options.part.fieldKey) {
    nextMaps = migrateFormPartMapsFieldKey(
      nextMaps,
      previous.fieldKey,
      options.part.fieldKey,
    );
  }

  if (
    typeof options.part.label === 'string' &&
    options.part.label !== previous.label
  ) {
    nextMaps = setFormPartLabelValue(
      nextMaps,
      options.part.fieldKey,
      options.editLocale,
      options.part.label,
    );
  }

  if (
    Array.isArray(options.part.options) &&
    JSON.stringify(options.part.options) !== JSON.stringify(previous.options)
  ) {
    nextMaps = setFormPartOptionsValue(
      nextMaps,
      options.part.fieldKey,
      options.editLocale,
      options.part.options,
    );
  }

  const nextParts = options.values.formParts.map((p, i) =>
    i === options.index ? options.part : p,
  );
  options.setFormPartMaps(() => nextMaps);
  options.setValues((prev) =>
    options.applyMapsToValues({ ...prev, formParts: nextParts }, nextMaps),
  );
  options.clearFieldError(`formParts.${options.index}.fieldKey`);
  options.clearFieldError(`formParts.${options.index}.label`);
  options.clearFieldError(`formParts.${options.index}.options`);
}
