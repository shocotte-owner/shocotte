import { TopSectionDraftEditor } from '@/components/admin/TopSectionDraftEditor';
import {
  AdminButton,
  AdminFieldError,
  AdminPageSection,
} from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { useContentEditLocale } from '@/hooks/useContentEditLocale';
import {
  createArticlesSectionDraft,
  createHtmlSectionDraft,
  type TopSectionDraft,
} from '@/lib/topSections';
import {
  settingFieldError,
  settingFieldErrorsWithChildren,
  topSectionBodyHtmlCssError,
} from '@/lib/validationErrors';

/** TOP セクション列の設定キー */
export const TOP_SECTIONS_KEY = 'topSections';

/**
 * TOP セクション列の追加・削除・並べ替え
 */
export function TopSectionsSettingSection({
  sections,
  onSectionsChange,
  onSectionChange,
  disabled,
  fieldErrors = {},
}: {
  sections: TopSectionDraft[];
  onSectionsChange: (sections: TopSectionDraft[]) => void;
  onSectionChange: (index: number, section: TopSectionDraft) => void;
  disabled?: boolean;
  fieldErrors?: Record<string, string>;
}) {
  const { t } = useAdminI18n();
  const { editLocale } = useContentEditLocale();
  const sectionListError =
    settingFieldError(fieldErrors, TOP_SECTIONS_KEY) ??
    settingFieldErrorsWithChildren(fieldErrors, TOP_SECTIONS_KEY)[0];

  /** 行を入れ替える */
  function moveSection(index: number, offset: number) {
    const target = index + offset;
    if (target < 0 || target >= sections.length) {
      return;
    }

    const next = [...sections];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    onSectionsChange(next);
  }

  return (
    <AdminPageSection
      title={t('ui.settings.topSectionsTitle')}
      description={t('ui.settings.topSectionsDescription')}
    >
      <AdminFieldError message={sectionListError} />
      <div className='space-y-4'>
        {sections.map((section, index) => (
          <TopSectionDraftEditor
            key={section.id}
            section={section}
            index={index}
            total={sections.length}
            onChange={(next) => onSectionChange(index, next)}
            onRemove={() =>
              onSectionsChange(sections.filter((_, i) => i !== index))
            }
            onMoveUp={() => moveSection(index, -1)}
            onMoveDown={() => moveSection(index, 1)}
            disabled={disabled}
            bodyHtmlError={topSectionBodyHtmlCssError(
              fieldErrors,
              section.id,
              editLocale,
            )}
          />
        ))}
        <div className='flex flex-col gap-2 sm:flex-row sm:flex-wrap'>
          <AdminButton
            type='button'
            variant='secondary'
            className='w-full sm:w-auto'
            onClick={() =>
              onSectionsChange([...sections, createHtmlSectionDraft()])
            }
            disabled={disabled}
          >
            {t('ui.settings.topSectionAddHtml')}
          </AdminButton>
          <AdminButton
            type='button'
            variant='secondary'
            className='w-full sm:w-auto'
            onClick={() =>
              onSectionsChange([...sections, createArticlesSectionDraft()])
            }
            disabled={disabled}
          >
            {t('ui.settings.topSectionAddArticles')}
          </AdminButton>
        </div>
      </div>
    </AdminPageSection>
  );
}
