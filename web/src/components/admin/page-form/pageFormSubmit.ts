import { resolveFormPartI18nLabels } from '@/components/admin/form-parts/formPartDefaults';
import type { TranslatableFieldMaps } from '@/lib/types';
import type React from 'react';
import { buildPageFormSubmitPayload } from './pageFormHelpers';
import {
  formPartsWireFromMaps,
  type FormPartTranslatableMaps,
} from './pageFormTranslatable';
import type { PageFormValues } from './pageFormTypes';

/** 固定ページフォームの保存 payload を組み立てて送信 */
export async function submitPageForm(
  e: React.SubmitEvent,
  options: {
    values: PageFormValues;
    translatableMaps: TranslatableFieldMaps;
    formPartMaps: FormPartTranslatableMaps;
    i18nEnabled: boolean;
    primaryLocale: string;
    t: (key: string) => string;
    submit: (payload: PageFormValues) => Promise<void>;
  },
): Promise<void> {
  e.preventDefault();
  const resolvedParts = resolveFormPartI18nLabels(
    options.values.formParts,
    options.t,
  );
  const wireParts = formPartsWireFromMaps(
    resolvedParts,
    options.formPartMaps,
    options.i18nEnabled,
    options.primaryLocale,
  );
  await options.submit(
    buildPageFormSubmitPayload({
      values: options.values,
      translatableMaps: options.translatableMaps,
      i18nEnabled: options.i18nEnabled,
      primaryLocale: options.primaryLocale,
      formParts: wireParts,
    }),
  );
}
