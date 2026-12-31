import { FormPartTranslationDrawer } from '@/components/admin/form-parts/FormPartTranslationDrawer';
import { FormPartsRows } from '@/components/admin/form-parts/FormPartsRows';
import type { FormPartTranslatableMaps } from '@/components/admin/form-parts/formPartTranslatable';
import { useFormPartsEditorState } from '@/components/admin/form-parts/useFormPartsEditorState';
import { AdminButton, AdminLabel } from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import type { AdminFormPartWire } from '@/lib/types';

/** フォームパーツの追加・編集・並び替え */
export function FormPartsEditor({
  parts,
  onChange,
  onPartChange,
  formPartMaps,
  onFormPartMapsChange,
  fieldErrors = {},
  onClearFieldError,
}: {
  parts: AdminFormPartWire[];
  onChange: (parts: AdminFormPartWire[]) => void;
  onPartChange?: (index: number, part: AdminFormPartWire) => void;
  formPartMaps: FormPartTranslatableMaps;
  onFormPartMapsChange: (maps: FormPartTranslatableMaps) => void;
  fieldErrors?: Record<string, string>;
  onClearFieldError?: (key: string) => void;
}) {
  const { t } = useAdminI18n();
  const editor = useFormPartsEditorState(parts);

  /** 指定インデックスのパーツを更新 */
  function updatePart(index: number, part: AdminFormPartWire) {
    if (onPartChange) {
      onPartChange(index, part);
      return;
    }

    onChange(parts.map((p, i) => (i === index ? part : p)));
  }

  return (
    <div className='space-y-4'>
      <div className='flex items-center justify-between gap-2'>
        <AdminLabel>{t('ui.formParts.sectionTitle')}</AdminLabel>
        <AdminButton
          type='button'
          variant='secondary'
          onClick={() =>
            editor.addPart(onChange, {
              fieldKey: `field${parts.length + 1}`,
              partType: 'input_text',
              label: t('ui.formParts.newFieldLabel'),
              required: false,
              options: null,
            })
          }
        >
          {t('ui.formParts.addField')}
        </AdminButton>
      </div>
      <FormPartsRows
        parts={parts}
        rowKeys={editor.rowKeys}
        addedIndices={editor.addedIndices}
        fieldErrors={fieldErrors}
        onClearFieldError={onClearFieldError}
        onUpdate={updatePart}
        onRemove={(index) => editor.removePart(index, onChange)}
        onMove={(index, direction) =>
          editor.movePart(index, direction, onChange)
        }
        onTranslate={editor.setTranslateIndex}
        emptyLabel={t('ui.formParts.empty')}
      />
      <FormPartTranslationDrawer
        open={editor.translateIndex !== null}
        part={
          editor.translateIndex !== null ? parts[editor.translateIndex] : null
        }
        index={editor.translateIndex ?? 0}
        maps={formPartMaps}
        onMapsChange={onFormPartMapsChange}
        onClose={() => editor.setTranslateIndex(null)}
        fieldErrors={fieldErrors}
        onClearFieldError={onClearFieldError}
      />
    </div>
  );
}
