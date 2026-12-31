import { ContentEditLocaleSwitcher } from '@/components/admin/content-edit-locale/ContentEditLocaleSwitcher';
import { FormPartTranslationDrawerPanel } from '@/components/admin/form-parts/FormPartTranslationDrawerPanel';
import type { FormPartTranslatableMaps } from '@/components/admin/form-parts/formPartTranslatable';
import { AdminButton } from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { useModalA11y } from '@/hooks/useModalA11y';
import type { AdminFormPartWire } from '@/lib/types';

/** フォームパーツ 1 行の label / options 翻訳ドロワー */
export function FormPartTranslationDrawer({
  open,
  part,
  index,
  maps,
  onMapsChange,
  onClose,
  fieldErrors,
  onClearFieldError,
}: {
  open: boolean;
  part: AdminFormPartWire | null;
  index: number;
  maps: FormPartTranslatableMaps;
  onMapsChange: (maps: FormPartTranslatableMaps) => void;
  onClose: () => void;
  fieldErrors: Record<string, string>;
  onClearFieldError?: (key: string) => void;
}) {
  const { t } = useAdminI18n();
  const cancelRef = useModalA11y(open, onClose);

  if (!open || part === null) {
    return null;
  }

  return (
    <div
      className='fixed inset-0 z-50 flex justify-end bg-black/40'
      role='presentation'
      onClick={onClose}
      data-testid='form-part-translation-drawer'
    >
      <div
        role='dialog'
        aria-modal='true'
        aria-labelledby='form-part-translation-title'
        className='flex h-full w-full max-w-md flex-col bg-white shadow-xl'
        onClick={(e) => e.stopPropagation()}
      >
        <div className='flex items-center justify-between gap-2 border-b border-slate-200 px-4 py-3'>
          <h2
            id='form-part-translation-title'
            className='text-base font-semibold text-slate-900'
          >
            {t('ui.formParts.translateTitle')}
          </h2>
          <AdminButton
            ref={cancelRef}
            type='button'
            variant='ghost'
            onClick={onClose}
          >
            {t('ui.common.close')}
          </AdminButton>
        </div>
        <div className='space-y-4 border-b border-slate-200 px-4 py-3'>
          <ContentEditLocaleSwitcher />
        </div>
        <div className='flex-1 overflow-y-auto px-4 py-4'>
          <FormPartTranslationDrawerPanel
            part={part}
            index={index}
            maps={maps}
            onMapsChange={onMapsChange}
            fieldErrors={fieldErrors}
            onClearFieldError={onClearFieldError}
          />
        </div>
      </div>
    </div>
  );
}
