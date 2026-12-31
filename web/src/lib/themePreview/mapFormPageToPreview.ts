import type { PageFormValues } from '@/components/admin/page-form/pageFormTypes';
import { resolveTranslatableString } from '@/lib/translatableContent';
import type {
  AdminFormPartWire,
  FormPartWire,
  PublicFormData,
  TranslatableOptionsWire,
} from '@/lib/types';

/**
 * 管理のラベルを公開 1 値にする
 *
 * @param label 表示文字列または locale マップ
 */
function previewFormLabel(label: AdminFormPartWire['label']): string {
  if (typeof label === 'string') {
    return label;
  }

  return resolveTranslatableString(label, '', '');
}

/**
 * 管理の選択肢を公開配列にする
 *
 * @param options 配列または locale マップ
 */
function previewFormOptions(options: TranslatableOptionsWire): string[] | null {
  if (options === null) {
    return null;
  }

  if (Array.isArray(options)) {
    return options;
  }

  for (const list of Object.values(options)) {
    if (list.length > 0) {
      return list;
    }
  }

  return [];
}

/**
 * 管理パーツを公開フォーム parts へ写す
 *
 * @param parts 管理パーツ
 */
export function mapAdminFormPartsToPreview(
  parts: AdminFormPartWire[],
): FormPartWire[] {
  return parts.map((part) => ({
    fieldKey: part.fieldKey,
    partType: part.partType,
    label: previewFormLabel(part.label),
    required: part.required,
    options: previewFormOptions(part.options),
    validationRegex: part.validationRegex,
    birthdate: part.birthdate,
  }));
}

/**
 * 固定ページフォーム値を公開フォーム props へ写す
 *
 * @param values 管理フォーム値
 */
export function mapFormPageToPreview(values: PageFormValues): PublicFormData {
  return {
    id: values.id ?? 0,
    title: values.title.trim(),
    slug: values.slug.trim(),
    eyebrow: values.eyebrow.trim() === '' ? null : values.eyebrow.trim(),
    body: values.body,
    successMessage: values.successMessage,
    parts: mapAdminFormPartsToPreview(values.formParts),
    metaTitle: values.metaTitle.trim() === '' ? null : values.metaTitle,
    metaDescription:
      values.metaDescription.trim() === '' ? null : values.metaDescription,
  };
}
