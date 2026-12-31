import { TopSectionDraftFields } from '@/components/admin/TopSectionDraftFields';
import {
  AdminButton,
  AdminIconActionButton,
  AdminLabel,
  AdminSelect,
} from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import {
  createSectionDraft,
  type TopSectionDraft,
  type TopSectionType,
} from '@/lib/topSections';
import { match } from 'ts-pattern';

const SECTION_TYPES: TopSectionType[] = ['html', 'articles'];

/**
 * 種別文字列をセクション種にする
 */
function sectionTypeFromValue(value: string): TopSectionType | null {
  return match(value)
    .with('html', 'articles', (type) => type)
    .otherwise(() => null);
}

/**
 * TOP セクション 1 件の編集
 */
export function TopSectionDraftEditor({
  section,
  index,
  total,
  onChange,
  onRemove,
  onMoveUp,
  onMoveDown,
  disabled,
  bodyHtmlError,
}: {
  section: TopSectionDraft;
  index: number;
  total: number;
  onChange: (section: TopSectionDraft) => void;
  onRemove: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  disabled?: boolean;
  bodyHtmlError?: string;
}) {
  const { t } = useAdminI18n();
  const idPrefix = `top-section-${section.id}`;

  return (
    <div
      className='space-y-4 rounded-lg border border-slate-200 bg-white p-4'
      data-top-section={section.id}
      data-top-section-type={section.type}
    >
      <div className='flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
        <div className='min-w-0 sm:max-w-xs'>
          <AdminLabel htmlFor={`${idPrefix}-type`}>
            {t('ui.settings.topSectionType')}
          </AdminLabel>
          <AdminSelect
            id={`${idPrefix}-type`}
            value={section.type}
            onChange={(e) => {
              const type = sectionTypeFromValue(e.target.value);
              if (type === null) {
                return;
              }
              onChange(createSectionDraft(type, section.id));
            }}
            disabled={disabled}
            className='mt-2'
          >
            {SECTION_TYPES.map((type) => (
              <option key={type} value={type}>
                {t(`ui.settings.topSectionTypes.${type}`)}
              </option>
            ))}
          </AdminSelect>
        </div>
        <div className='flex flex-wrap gap-2'>
          <AdminButton
            type='button'
            variant='ghost'
            disabled={disabled || index === 0}
            onClick={onMoveUp}
          >
            {t('ui.common.moveUp')}
          </AdminButton>
          <AdminButton
            type='button'
            variant='ghost'
            disabled={disabled || index >= total - 1}
            onClick={onMoveDown}
          >
            {t('ui.common.moveDown')}
          </AdminButton>
          <AdminIconActionButton
            action='delete'
            disabled={disabled}
            onClick={onRemove}
          />
        </div>
      </div>
      <TopSectionDraftFields
        section={section}
        idPrefix={idPrefix}
        onChange={onChange}
        disabled={disabled}
        bodyHtmlError={bodyHtmlError}
      />
    </div>
  );
}
