import { RegisteredThemeDeleteButton } from '@/components/admin/RegisteredThemeDeleteButton';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import type { RegisteredTheme } from '@/lib/registeredThemesApi';
import { operatorVisibleThemeDescription } from '@/lib/themeAdminDescription';

/** 削除行の最小高さ（カード間の下端揃え用） */
const THEME_CARD_FOOTER_MIN_HEIGHT_CLASS = 'min-h-7';

/** テーマスウォッチ用の汎用クラス */
function themeSwatchClass(): string {
  return 'bg-slate-200 text-slate-700';
}

/**
 * 現行テーマ（保存済み・公開サイトで使用中）の右上チェック
 */
function ThemeAppliedCheck() {
  return (
    <span
      className='pointer-events-none absolute right-2 top-2 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-emerald-600 text-xl font-bold leading-none text-white sm:right-3 sm:top-3 sm:h-10 sm:w-10 sm:text-2xl'
      aria-hidden
    >
      ✓
    </span>
  );
}

/** テーマ範囲のリスト（My／EC） */
function ThemeCoverageList({
  coversMember,
  coversEc,
  memberLabel,
  ecLabel,
}: {
  coversMember: boolean;
  coversEc: boolean;
  memberLabel: string;
  ecLabel: string;
}) {
  if (!coversMember && !coversEc) {
    return null;
  }

  return (
    <ul className='mt-1 list-disc space-y-0.5 pl-4 text-xs text-slate-500'>
      {coversMember ? <li>{memberLabel}</li> : null}
      {coversEc ? <li>{ecLabel}</li> : null}
    </ul>
  );
}

/** カード左／上のプレビュー（キャプチャ優先、無ければ頭文字） */
function ThemeCardPreview({
  preview,
  previewTopUrl,
  name,
}: {
  preview: string;
  previewTopUrl: string | null;
  name: string;
}) {
  const frameClass = `shrink-0 overflow-hidden rounded-md md:mb-3 md:w-full md:rounded-lg ${
    previewTopUrl
      ? 'h-10 w-10 md:h-24'
      : `flex h-10 w-10 items-center justify-center text-sm font-semibold md:h-24 md:text-base ${themeSwatchClass()}`
  }`;

  if (previewTopUrl !== null) {
    return (
      <div className={frameClass}>
        {/* eslint-disable-next-line @next/next/no-img-element -- 管理 API の同一オリジン画像 */}
        <img
          src={previewTopUrl}
          alt=''
          className='h-full w-full object-cover'
        />
        <span className='sr-only'>{name}</span>
      </div>
    );
  }

  return <div className={frameClass}>{preview}</div>;
}

/** テーマ選択カード 1 件 */
function ThemeSettingOptionCard({
  slug,
  name,
  preview,
  previewTopUrl,
  description,
  coversMember,
  coversEc,
  memberLabel,
  ecLabel,
  highlighted,
  applied,
  disabled,
  registeredTheme,
  onSelect,
  onThemeDeleted,
}: {
  slug: string;
  name: string;
  preview: string;
  previewTopUrl: string | null;
  description: string;
  coversMember: boolean;
  coversEc: boolean;
  memberLabel: string;
  ecLabel: string;
  highlighted: boolean;
  applied: boolean;
  disabled?: boolean;
  registeredTheme?: RegisteredTheme;
  onSelect: (slug: string) => void;
  onThemeDeleted?: (slug: string, activeThemeReset: boolean) => void;
}) {
  const canDelete =
    registeredTheme !== undefined &&
    onThemeDeleted !== undefined &&
    registeredTheme.slug !== 'default';

  return (
    <li className='h-full'>
      <div
        className={`relative flex h-full flex-col rounded-lg border-2 bg-white transition-colors hover:bg-slate-50/80 ${
          highlighted
            ? 'border-slate-400 bg-slate-50'
            : 'border-slate-200 hover:border-slate-300'
        }`}
      >
        {applied ? <ThemeAppliedCheck /> : null}
        <button
          type='button'
          data-theme-slug={slug}
          disabled={disabled}
          onClick={() => onSelect(slug)}
          aria-pressed={highlighted}
          className='flex w-full flex-1 items-center gap-3 rounded-t-md px-3 py-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2 disabled:opacity-50 md:block md:p-4'
        >
          <ThemeCardPreview
            preview={preview}
            previewTopUrl={previewTopUrl}
            name={name}
          />
          <div
            className={`min-w-0 flex-1 md:flex-none ${applied ? 'pr-10 md:pr-12' : ''}`}
          >
            <p className='text-sm font-semibold text-slate-900'>{name}</p>
            {description.trim() !== '' ? (
              <p className='mt-0.5 text-xs text-slate-500 md:mt-1'>
                {description}
              </p>
            ) : null}
            <ThemeCoverageList
              coversMember={coversMember}
              coversEc={coversEc}
              memberLabel={memberLabel}
              ecLabel={ecLabel}
            />
          </div>
        </button>
        <div
          className={`px-3 pb-3 md:px-4 md:pb-4 ${THEME_CARD_FOOTER_MIN_HEIGHT_CLASS}`}
        >
          {canDelete ? (
            <RegisteredThemeDeleteButton
              theme={registeredTheme}
              disabled={disabled}
              onDeleted={onThemeDeleted}
            />
          ) : null}
        </div>
      </div>
    </li>
  );
}

/** テーマ選択グリッド */
export function ThemeSettingOptionList({
  options,
  themes,
  highlightSlug,
  appliedSlug,
  disabled,
  onChange,
  onThemeDeleted,
}: {
  options: Array<{
    slug: string;
    name: string;
    description: string;
    coversMember: boolean;
    coversEc: boolean;
    preview: string;
    previewTopUrl: string | null;
  }>;
  themes: RegisteredTheme[];
  /** フォーム上のハイライト（未保存の仮選択を含む） */
  highlightSlug: string;
  /** 保存済みで公開サイトに出ている現行テーマ */
  appliedSlug: string;
  disabled?: boolean;
  onChange: (slug: string) => void;
  onThemeDeleted?: (slug: string, activeThemeReset: boolean) => void;
}) {
  const { t } = useAdminI18n();
  const memberLabel = t('ui.settings.themeCoversMember');
  const ecLabel = t('ui.settings.themeCoversEc');

  return (
    <ul className='space-y-2 md:grid md:grid-cols-2 md:items-stretch md:gap-3 md:space-y-0 lg:grid-cols-3'>
      {options.map((opt) => {
        const highlighted = highlightSlug === opt.slug;
        const applied = appliedSlug === opt.slug;
        const description = operatorVisibleThemeDescription(opt.description);
        const registeredTheme = themes.find((theme) => theme.slug === opt.slug);

        return (
          <ThemeSettingOptionCard
            key={opt.slug}
            slug={opt.slug}
            name={opt.name}
            preview={opt.preview}
            previewTopUrl={opt.previewTopUrl}
            description={description}
            coversMember={opt.coversMember}
            coversEc={opt.coversEc}
            memberLabel={memberLabel}
            ecLabel={ecLabel}
            highlighted={highlighted}
            applied={applied}
            disabled={disabled}
            registeredTheme={registeredTheme}
            onSelect={onChange}
            onThemeDeleted={onThemeDeleted}
          />
        );
      })}
    </ul>
  );
}
