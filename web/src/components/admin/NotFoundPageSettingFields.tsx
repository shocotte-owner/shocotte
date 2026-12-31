import { AdminRichHtmlSettingField } from '@/components/admin/AdminRichHtmlSettingField';
import {
  AdminButton,
  AdminFieldError,
  AdminInput,
  AdminLabel,
} from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';

/** 404 専用ページの見出し・本文欄 */
export function NotFoundPageSettingFields({
  title,
  body,
  titlePlaceholder,
  bodyPlaceholder,
  onTitleChange,
  onBodyChange,
  disabled,
  fieldErrors,
}: {
  title: string;
  body: string;
  titlePlaceholder: string;
  bodyPlaceholder: string;
  onTitleChange: (value: string) => void;
  onBodyChange: (value: string) => void;
  disabled?: boolean;
  fieldErrors: Record<string, string>;
}) {
  const { t } = useAdminI18n();

  return (
    <div className='space-y-4'>
      <div>
        <AdminLabel htmlFor='not-found-page-title'>
          {t('ui.settings.notFoundPageHeading')}
        </AdminLabel>
        <AdminInput
          id='not-found-page-title'
          value={title}
          onChange={(e) => onTitleChange(e.target.value)}
          placeholder={titlePlaceholder}
          disabled={disabled}
          className='mt-2'
          error={fieldErrors.title}
        />
        <AdminFieldError message={fieldErrors.title} />
      </div>

      <AdminRichHtmlSettingField
        id='not-found-page-body'
        label={t('ui.common.body')}
        value={body}
        onChange={onBodyChange}
        disabled={disabled}
        error={fieldErrors.body}
        minHeight='10rem'
        placeholder={bodyPlaceholder}
      />
    </div>
  );
}

/** 登録済みのときだけ出す「既定に戻す」操作 */
export function NotFoundPageClearAction({
  registered,
  disabled,
  onRequestClear,
}: {
  registered: boolean;
  disabled?: boolean;
  onRequestClear: () => void;
}) {
  const { t } = useAdminI18n();

  if (!registered) {
    return null;
  }

  return (
    <div className='mt-6 flex flex-col gap-2 border-t border-slate-200 pt-4 sm:flex-row sm:items-center sm:justify-between'>
      <p className='text-sm text-slate-600'>
        {t('ui.settings.notFoundPageClearHint')}
      </p>
      <AdminButton
        type='button'
        variant='danger'
        disabled={disabled}
        onClick={onRequestClear}
        className='w-full sm:w-auto'
      >
        {t('ui.settings.notFoundPageClear')}
      </AdminButton>
    </div>
  );
}
