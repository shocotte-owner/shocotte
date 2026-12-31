import {
  getDefaultFormParts,
  resolveFormPartI18nLabels,
} from '@/components/admin/form-parts/formPartDefaults';
import type { PageFormInitial, PageFormValues } from './pageFormTypes';
import { EMPTY_PAGE_FORM } from './pageFormTypes';

/** 固定ページフォームの初期 values（新規はデフォルト formParts 付き） */
export function initialPageFormValues(
  initial: PageFormInitial | undefined,
  t: (key: string) => string,
): PageFormValues {
  if (initial?.values) {
    return initial.values;
  }

  return {
    ...EMPTY_PAGE_FORM,
    formParts: getDefaultFormParts(t),
  };
}

/** i18n ロード後にデフォルトパーツラベルを解決 */
export function resolvePageFormPartsForI18n(
  parts: PageFormValues['formParts'],
  t: (key: string) => string,
  isNewPage: boolean,
): PageFormValues['formParts'] {
  let nextParts = resolveFormPartI18nLabels(parts, t);
  if (
    isNewPage &&
    nextParts.some(
      (part) => typeof part.label === 'string' && part.label.startsWith('ui.'),
    )
  ) {
    nextParts = getDefaultFormParts(t);
  }
  return nextParts;
}
