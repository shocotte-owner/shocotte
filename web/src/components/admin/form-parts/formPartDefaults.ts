import type { AdminTranslateFn } from '@/lib/adminI18nHelpers';
import type { AdminFormPartWire } from '@/lib/types';

/**
 * 辞書未ロード時に焼き付いた ui.* キーラベルを再翻訳する
 */
export function resolveFormPartI18nLabels(
  parts: AdminFormPartWire[],
  t: AdminTranslateFn,
): AdminFormPartWire[] {
  return parts.map((part) => {
    if (typeof part.label !== 'string' || !part.label.startsWith('ui.')) {
      return part;
    }
    const resolved = t(part.label);
    if (resolved === part.label) {
      return part;
    }
    return { ...part, label: resolved };
  });
}

/** 新規フォームページの初期パーツ（contact デフォルト相当） */
export function getDefaultFormParts(t: AdminTranslateFn): AdminFormPartWire[] {
  return [
    {
      fieldKey: 'name',
      partType: 'input_text',
      label: t('ui.formParts.defaults.name'),
      required: true,
      options: null,
    },
    {
      fieldKey: 'email',
      partType: 'input_email',
      label: t('ui.formParts.defaults.email'),
      required: true,
      options: null,
    },
    {
      fieldKey: 'message',
      partType: 'textarea',
      label: t('ui.formParts.defaults.message'),
      required: true,
      options: null,
    },
  ];
}
