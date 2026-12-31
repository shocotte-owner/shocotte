import { AdminHtmlSourceField } from '@/components/admin/AdminHtmlSourceField';
import { AdminInput, AdminLabel } from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import {
  TOP_ARTICLES_LIMIT_DEFAULT,
  TOP_ARTICLES_LIMIT_MAX,
  TOP_ARTICLES_LIMIT_MIN,
  normalizeTopArticlesLimit,
} from '@/lib/topArticlesLimit';
import type { TopSectionDraft } from '@/lib/topSections';
import { match } from 'ts-pattern';

/**
 * セクション種別ごとの入力欄
 */
export function TopSectionDraftFields({
  section,
  idPrefix,
  onChange,
  disabled,
  bodyHtmlError,
}: {
  section: TopSectionDraft;
  idPrefix: string;
  onChange: (section: TopSectionDraft) => void;
  disabled?: boolean;
  bodyHtmlError?: string;
}) {
  const { t } = useAdminI18n();

  return match(section)
    .with({ type: 'html' }, (html) => (
      <AdminHtmlSourceField
        id={`${idPrefix}-html`}
        label={t('ui.settings.topSectionHtml')}
        hint={t('ui.settings.topSectionHtmlHint')}
        value={html.bodyHtml}
        onChange={(bodyHtml) => onChange({ ...html, bodyHtml })}
        disabled={disabled}
        error={bodyHtmlError}
      />
    ))
    .with({ type: 'articles' }, (articles) => (
      <div className='space-y-3'>
        <p className='text-sm text-slate-500'>
          {t('ui.settings.topSectionArticlesHint')}
        </p>
        <div className='space-y-2'>
          <AdminLabel htmlFor={`${idPrefix}-articles-limit`}>
            {t('ui.settings.topSectionArticlesLimit')}
          </AdminLabel>
          <AdminInput
            id={`${idPrefix}-articles-limit`}
            type='number'
            min={TOP_ARTICLES_LIMIT_MIN}
            max={TOP_ARTICLES_LIMIT_MAX}
            value={String(articles.limit)}
            disabled={disabled}
            className='w-full sm:max-w-xs'
            onChange={(event) => {
              const raw = event.target.value.trim();
              if (raw === '') {
                onChange({
                  ...articles,
                  limit: TOP_ARTICLES_LIMIT_DEFAULT,
                });

                return;
              }

              const parsed = Number.parseInt(raw, 10);
              if (Number.isNaN(parsed)) {
                return;
              }

              onChange({ ...articles, limit: parsed });
            }}
            onBlur={() =>
              onChange({
                ...articles,
                limit: normalizeTopArticlesLimit(articles.limit),
              })
            }
          />
          <p className='text-sm text-slate-500'>
            {t('ui.settings.topSectionArticlesLimitHint')}
          </p>
        </div>
      </div>
    ))
    .exhaustive();
}
