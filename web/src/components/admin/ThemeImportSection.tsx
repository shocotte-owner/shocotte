import { ThemeImportFeedback } from '@/components/admin/ThemeImportFeedback';
import { ThemeImportRegisteredThemesHint } from '@/components/admin/ThemeImportRegisteredThemesHint';
import { AdminButton } from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { useThemeImport } from '@/hooks/useThemeImport';
import {
  formatRegisteredThemeSlugList,
  type RegisteredTheme,
} from '@/lib/registeredThemesApi';
import { useEffect, useRef, type RefObject } from 'react';

/** 部品 HTML 取り込み UI */
export function ThemeImportSection({
  disabled,
  visible = true,
  themes,
  loading: registeredLoading,
  error: registeredError,
  onImportSuccess,
}: {
  /** 親フォーム保存中などで無効化 */
  disabled?: boolean;
  /** 設定読み込み成功時のみ表示 */
  visible?: boolean;
  themes: RegisteredTheme[];
  loading: boolean;
  error: string | null;
  /** 取り込み成功時（識別子を渡す） */
  onImportSuccess: (slug: string) => void;
}) {
  const { t } = useAdminI18n();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const state = useThemeImport(disabled, {
    onSuccess: onImportSuccess,
  });
  useEffect(() => {
    if (state.selectedFiles.length === 0 && fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }, [state.selectedFiles]);
  const registeredList = formatRegisteredThemeSlugList(themes);

  if (!visible) {
    return null;
  }

  return (
    <div
      className='flex flex-col gap-4 rounded-lg border border-slate-200 p-4 md:p-5'
      data-testid='theme-import-section'
    >
      <ThemeImportSectionHeader
        registeredList={registeredList}
        registeredLoading={registeredLoading}
        registeredError={registeredError}
      />

      <ThemeImportSlugNameFields state={state} disabled={disabled} />

      <ThemeImportFilePicker
        fileInputRef={fileInputRef}
        state={state}
        disabled={disabled}
      />

      <div className='flex flex-col gap-3 border-t border-slate-100 pt-4'>
        <AdminButton
          type='button'
          variant='secondary'
          disabled={!state.canRun}
          onClick={state.runImport}
          data-testid='theme-import-run'
          style={
            state.selectedFiles.length > 0
              ? {
                  backgroundColor: '#e34234',
                  borderColor: '#b42318',
                  color: '#ffffff',
                }
              : undefined
          }
        >
          {state.pending
            ? t('ui.settings.themeImport.running')
            : t('ui.settings.themeImport.run')}
        </AdminButton>

        <ThemeImportFeedback
          message={state.message}
          error={state.error}
          violations={state.violations}
          warnings={state.warnings}
          fallbackPages={state.fallbackPages}
          output={state.output}
        />
      </div>
    </div>
  );
}

/** 取り込みセクションの見出し */
function ThemeImportSectionHeader({
  registeredList,
  registeredLoading,
  registeredError,
}: {
  registeredList: string;
  registeredLoading: boolean;
  registeredError: string | null;
}) {
  const { t } = useAdminI18n();

  return (
    <div>
      <h3 className='text-sm font-semibold text-slate-900'>
        {t('ui.settings.themeImport.title')}
      </h3>
      <p className='mt-1 text-sm text-slate-500'>
        {t('ui.settings.themeImport.description')}
      </p>
      <ThemeImportRegisteredThemesHint
        loading={registeredLoading}
        error={registeredError}
        registeredList={registeredList}
      />
    </div>
  );
}

/** slug / 表示名フィールド */
function ThemeImportSlugNameFields({
  state,
  disabled,
}: {
  state: ReturnType<typeof useThemeImport>;
  disabled?: boolean;
}) {
  const { t } = useAdminI18n();

  return (
    <div className='grid gap-3 sm:grid-cols-2'>
      <label className='block text-sm'>
        <span className='mb-1 block font-medium text-slate-700'>
          {t('ui.settings.themeImport.slugLabel')}
        </span>
        <input
          type='text'
          value={state.slug}
          onChange={(event) => state.setSlug(event.target.value)}
          disabled={disabled || state.pending || state.manifestLoaded}
          readOnly={state.manifestLoaded}
          className='w-full rounded border border-slate-300 px-3 py-2 text-sm read-only:bg-slate-50'
          autoComplete='off'
        />
        {state.manifestLoaded ? (
          <p className='mt-1 text-xs text-slate-500'>
            {t('ui.settings.themeImport.manifestAutoFilled')}
          </p>
        ) : null}
      </label>

      <label className='block text-sm'>
        <span className='mb-1 block font-medium text-slate-700'>
          {t('ui.settings.themeImport.nameLabel')}
        </span>
        <input
          type='text'
          value={state.name}
          onChange={(event) => state.setName(event.target.value)}
          disabled={disabled || state.pending || state.manifestLoaded}
          readOnly={state.manifestLoaded}
          className='w-full rounded border border-slate-300 px-3 py-2 text-sm read-only:bg-slate-50'
          autoComplete='off'
        />
      </label>
    </div>
  );
}

/** 部品フォルダの選択 */
function ThemeImportFilePicker({
  fileInputRef,
  state,
  disabled,
}: {
  fileInputRef: RefObject<HTMLInputElement | null>;
  state: ReturnType<typeof useThemeImport>;
  disabled?: boolean;
}) {
  const { t } = useAdminI18n();

  return (
    <div className='text-sm'>
      <span className='mb-1 block font-medium text-slate-700'>
        {t('ui.settings.themeImport.partsLabel')}
      </span>
      <input
        ref={fileInputRef}
        type='file'
        multiple
        // 部品フォルダ（media/ 配下を含む）を一括選択する
        {...{
          webkitdirectory: '',
          directory: '',
        }}
        disabled={disabled || state.pending}
        onChange={(event) => {
          void state.handleFilesChange(event.target.files);
        }}
        className='sr-only'
        data-testid='theme-import-parts-input'
      />
      <AdminButton
        type='button'
        variant='secondary'
        disabled={disabled || state.pending}
        onClick={() => fileInputRef.current?.click()}
        data-testid='theme-import-choose-folder'
      >
        {t('ui.settings.themeImport.chooseFolder')}
      </AdminButton>
      <p className='mt-1 text-xs text-slate-500'>
        {t('ui.settings.themeImport.partsHint')}
      </p>
      {state.manifestError ? (
        <p className='mt-1 text-xs text-red-600' role='alert'>
          {state.manifestError}
        </p>
      ) : null}
      {!state.hasManifest && state.selectedFiles.length > 0 ? (
        <p className='mt-1 text-xs text-amber-700' role='status'>
          {t('ui.settings.themeImport.manifestMissing')}
        </p>
      ) : null}
      {state.selectedFiles.length > 0 ? (
        <p className='mt-1 text-xs text-slate-500'>
          {t('ui.settings.themeImport.selectedCount', {
            count: state.selectedFiles.length,
          })}
        </p>
      ) : null}
      {state.excludedCount > 0 ? (
        <p className='mt-1 text-xs text-amber-700' role='status'>
          {t('ui.settings.themeImport.excludedCount', {
            count: state.excludedCount,
          })}
        </p>
      ) : null}
    </div>
  );
}
