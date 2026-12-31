import { AdminFormAlerts } from '@/components/admin/AdminFormAlerts';
import { AdminSeoFieldsPanel } from '@/components/admin/AdminSeoFieldsPanel';
import { RichTextEditor } from '@/components/admin/RichTextEditor';
import { ContentEditLocaleSwitcher } from '@/components/admin/content-edit-locale/ContentEditLocaleSwitcher';
import type { FormPartTranslatableMaps } from '@/components/admin/form-parts/formPartTranslatable';
import { FormPageTypeFields } from '@/components/admin/page-form/FormPageTypeFields';
import { AdminFieldError, AdminInput, AdminLabel } from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { isArticlesParentPage } from '@/lib/articlesListPage';
import { formAlertBanner } from '@/lib/formAlertBanner';
import type { TaxonomyOption } from '@/lib/taxonomyTranslatable';
import type { AdminFormPartWire, TranslatableFieldMaps } from '@/lib/types';
import type React from 'react';
import { ArticlesListPageFields } from './ArticlesListPageFields';
import { NormalStaticDecorField } from './NormalStaticDecorFields';
import { NormalStaticHeroCtaFields } from './NormalStaticHeroCtaFields';
import { PagePublishPanel } from './PagePublishPanel';
import { PageTranslatableSummary } from './PageTranslatableSummary';
import type { PageFormSet, PageFormValues } from './pageFormTypes';

/** 固定ページ識別子（言語コードと同名は使えない） */
function PageFormSlugField({
  values,
  set,
  fieldErrors,
}: {
  values: PageFormValues;
  set: PageFormSet;
  fieldErrors: Record<string, string>;
}) {
  const { t } = useAdminI18n();
  const parentLocked = isArticlesParentPage(values);

  return (
    <div>
      <AdminLabel htmlFor='page-slug'>{t('ui.common.slug')}</AdminLabel>
      <AdminInput
        id='page-slug'
        value={values.slug}
        onChange={(e) => set('slug', e.target.value)}
        className='mt-2'
        required
        disabled={parentLocked}
        error={fieldErrors.slug}
        aria-describedby='page-slug-locale-hint'
      />
      <p id='page-slug-locale-hint' className='mt-1 text-xs text-slate-500'>
        {t('ui.pages.slugLocaleHint')}
      </p>
      <AdminFieldError message={fieldErrors.slug} />
    </div>
  );
}

/** 固定ページフォームのメイン列（タイトル・本文・フォーム種別ブロック） */
function PageFormMainFields({
  values,
  set,
  formPartMaps,
  handleFormPartMapsChange,
  handleFormPartsChange,
  handleFormPartChange,
  fieldErrors,
  clearFieldError,
}: {
  values: PageFormValues;
  set: PageFormSet;
  formPartMaps: FormPartTranslatableMaps;
  handleFormPartMapsChange: (maps: FormPartTranslatableMaps) => void;
  handleFormPartsChange: (parts: AdminFormPartWire[]) => void;
  handleFormPartChange: (index: number, part: AdminFormPartWire) => void;
  fieldErrors: Record<string, string>;
  clearFieldError: (key: string) => void;
}) {
  const { t } = useAdminI18n();

  return (
    <div className='space-y-4'>
      <NormalStaticDecorField
        kind='eyebrow'
        values={values}
        set={set}
        fieldErrors={fieldErrors}
      />

      <div>
        <AdminLabel htmlFor='page-title'>{t('ui.common.title')}</AdminLabel>
        <AdminInput
          id='page-title'
          value={values.title}
          onChange={(e) => set('title', e.target.value)}
          className='mt-2'
          required
          error={fieldErrors.title}
        />
        <AdminFieldError message={fieldErrors.title} />
      </div>

      <NormalStaticDecorField
        kind='lead'
        values={values}
        set={set}
        fieldErrors={fieldErrors}
      />

      <PageFormSlugField values={values} set={set} fieldErrors={fieldErrors} />

      <div>
        <AdminLabel>{t('ui.common.body')}</AdminLabel>
        <div className='mt-2 rounded border border-slate-300 bg-white'>
          <RichTextEditor
            value={values.body}
            onChange={(html) => set('body', html)}
            variant='embedded'
          />
        </div>
        <AdminFieldError message={fieldErrors.body} />
      </div>

      <NormalStaticHeroCtaFields
        values={values}
        set={set}
        fieldErrors={fieldErrors}
      />

      {values.pageType === 'form' && (
        <FormPageTypeFields
          values={values}
          set={set}
          formPartMaps={formPartMaps}
          onFormPartMapsChange={handleFormPartMapsChange}
          onFormPartsChange={handleFormPartsChange}
          onFormPartChange={handleFormPartChange}
          fieldErrors={fieldErrors}
          clearFieldError={clearFieldError}
        />
      )}
    </div>
  );
}

/** 固定ページフォームの編集フォーム本体 */
export function PageFormEditForm({
  values,
  set,
  translatableMaps,
  formPartMaps,
  handleFormPartMapsChange,
  handleFormPartsChange,
  handleFormPartChange,
  categories,
  tags,
  banner,
  fieldErrors,
  clearFieldError,
  onSubmit,
}: {
  values: PageFormValues;
  set: PageFormSet;
  translatableMaps: TranslatableFieldMaps;
  formPartMaps: FormPartTranslatableMaps;
  handleFormPartMapsChange: (maps: FormPartTranslatableMaps) => void;
  handleFormPartsChange: (parts: AdminFormPartWire[]) => void;
  handleFormPartChange: (index: number, part: AdminFormPartWire) => void;
  categories: TaxonomyOption[];
  tags: TaxonomyOption[];
  banner: string | null;
  fieldErrors: Record<string, string>;
  clearFieldError: (key: string) => void;
  onSubmit: (e: React.SubmitEvent) => void;
}) {
  return (
    <form id='page-form' onSubmit={onSubmit} noValidate>
      <AdminFormAlerts banner={formAlertBanner(banner, fieldErrors)} />

      <div className='mb-4 space-y-3'>
        <ContentEditLocaleSwitcher compact />
        <PageTranslatableSummary maps={translatableMaps} />
      </div>

      <div className='grid gap-6 lg:grid-cols-[1fr_340px]'>
        <PageFormMainFields
          values={values}
          set={set}
          formPartMaps={formPartMaps}
          handleFormPartMapsChange={handleFormPartMapsChange}
          handleFormPartsChange={handleFormPartsChange}
          handleFormPartChange={handleFormPartChange}
          fieldErrors={fieldErrors}
          clearFieldError={clearFieldError}
        />

        <aside className='space-y-4'>
          <PagePublishPanel
            values={values}
            set={set}
            fieldErrors={fieldErrors}
          />
          {values.pageType === 'articles' && (
            <ArticlesListPageFields
              values={values}
              set={set}
              categories={categories}
              tags={tags}
              fieldErrors={fieldErrors}
            />
          )}
          <AdminSeoFieldsPanel
            idPrefix='page'
            metaTitle={values.metaTitle}
            metaDescription={values.metaDescription}
            onMetaTitleChange={(v) => set('metaTitle', v)}
            onMetaDescriptionChange={(v) => set('metaDescription', v)}
            fieldErrors={fieldErrors}
          />
        </aside>
      </div>
    </form>
  );
}
