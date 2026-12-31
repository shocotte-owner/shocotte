import { ThemeSettingOptionList } from '@/components/admin/ThemeSettingOptionList';
import { AdminFieldError } from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import type { AdminTranslateFn } from '@/lib/adminI18nHelpers';
import type { RegisteredTheme } from '@/lib/registeredThemesApi';
import { resolveAdminThemeHighlightSlug } from '@/lib/resolveAdminThemeSelection';
import { operatorVisibleThemeDescription } from '@/lib/themeAdminDescription';
import { settingFieldError } from '@/lib/validationErrors';

const ACTIVE_THEME_KEY = 'activeTheme';

/** `theme.meta` を優先し、`admin.php` にキーがあれば上書きする */
function resolveThemeText(
  t: AdminTranslateFn,
  slug: string,
  field: 'name' | 'description',
  catalogValue: string,
): string {
  const key = `ui.settings.themes.${slug}.${field}`;
  const translated = t(key);

  return translated !== key ? translated : catalogValue;
}

/** ロード中スケルトン */
function ThemeSettingSkeleton() {
  return (
    <div className='grid gap-3 md:grid-cols-2 lg:grid-cols-3'>
      {['a', 'b', 'c'].map((key) => (
        <div
          key={key}
          className='h-28 animate-pulse rounded-lg border border-slate-200 bg-slate-100'
        />
      ))}
    </div>
  );
}

/**
 * テーマ選択肢を描画用に整形する
 *
 * @param t 翻訳関数
 * @param themes 登録済みテーマ
 */
function buildThemeOptions(
  t: AdminTranslateFn,
  themes: readonly RegisteredTheme[],
) {
  return themes.map((theme) => {
    const name = resolveThemeText(t, theme.slug, 'name', theme.name);
    const description = operatorVisibleThemeDescription(
      resolveThemeText(t, theme.slug, 'description', theme.description),
    );

    return {
      slug: theme.slug,
      name,
      description,
      coversMember: theme.coversMember,
      coversEc: theme.coversEc,
      preview: name.slice(0, 1),
      previewTopUrl: theme.previewTopUrl ?? null,
    };
  });
}

/** ロード・エラー・欠落テーマの状態表示 */
function ThemeSettingStatus({
  loading,
  error,
  savedSlugMissing,
  missingThemeMessage,
}: {
  loading: boolean;
  error: string | null;
  savedSlugMissing: boolean;
  missingThemeMessage: string;
}) {
  if (loading) {
    return <ThemeSettingSkeleton />;
  }
  if (error) {
    return (
      <p className='text-sm text-red-600' role='alert'>
        {error}
      </p>
    );
  }
  if (savedSlugMissing) {
    return (
      <p className='text-sm text-amber-800' role='status'>
        {missingThemeMessage}
      </p>
    );
  }

  return null;
}

/** 選択中テーマの説明＋範囲リスト */
function ThemeSelectedDetail({
  description,
  coversMember,
  coversEc,
  memberLabel,
  ecLabel,
}: {
  description: string;
  coversMember: boolean;
  coversEc: boolean;
  memberLabel: string;
  ecLabel: string;
}) {
  if (description === '') {
    return null;
  }

  return (
    <div className='space-y-1 text-sm text-slate-600'>
      <p>{description}</p>
      {coversMember || coversEc ? (
        <ul className='list-disc space-y-0.5 pl-5'>
          {coversMember ? <li>{memberLabel}</li> : null}
          {coversEc ? <li>{ecLabel}</li> : null}
        </ul>
      ) : null}
    </div>
  );
}

/** 公開テーマ選択 UI */
export function ThemeSettingSection({
  value,
  savedValue,
  onChange,
  disabled,
  fieldErrors = {},
  themes,
  loading,
  error,
  onThemeDeleted,
}: {
  value: string;
  savedValue: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  fieldErrors?: Record<string, string>;
  themes: RegisteredTheme[];
  loading: boolean;
  error: string | null;
  onThemeDeleted?: (slug: string, activeThemeReset: boolean) => void;
}) {
  const { t } = useAdminI18n();
  const {
    formSlug,
    savedSlug,
    appliedSlug,
    highlightSlug,
    dirty,
    savedSlugMissing,
  } = resolveAdminThemeHighlightSlug(value, savedValue, themes);
  const options = buildThemeOptions(t, themes);
  const detailSlug = dirty && formSlug !== '' ? formSlug : appliedSlug;
  const selected = options.find((opt) => opt.slug === detailSlug);
  const missingThemeMessage = t('ui.settings.themeMissingFallback', {
    slug: savedSlug,
  });

  const showOptions = !loading && error === null;

  return (
    <div className='space-y-4'>
      <ThemeSettingStatus
        loading={loading}
        error={error}
        savedSlugMissing={savedSlugMissing}
        missingThemeMessage={missingThemeMessage}
      />
      {showOptions ? (
        <ThemeSettingOptionList
          options={options}
          themes={themes}
          highlightSlug={highlightSlug}
          appliedSlug={appliedSlug}
          disabled={disabled}
          onChange={onChange}
          onThemeDeleted={onThemeDeleted}
        />
      ) : null}

      {selected ? (
        <ThemeSelectedDetail
          description={selected.description}
          coversMember={selected.coversMember}
          coversEc={selected.coversEc}
          memberLabel={t('ui.settings.themeCoversMember')}
          ecLabel={t('ui.settings.themeCoversEc')}
        />
      ) : null}

      <AdminFieldError
        message={settingFieldError(fieldErrors, ACTIVE_THEME_KEY)}
      />
    </div>
  );
}

export { ACTIVE_THEME_KEY };
