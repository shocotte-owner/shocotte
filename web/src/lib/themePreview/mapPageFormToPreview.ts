import type { PageFormValues } from '@/components/admin/page-form/pageFormTypes';
import { mapFormPageToPreview } from '@/lib/themePreview/mapFormPageToPreview';
import type { PublicFormData, PublicPageData } from '@/lib/types';
import { match } from 'ts-pattern';

/** 通常固定ページのプレビュー入力 */
export type StaticPagePreviewMapped = {
  kind: 'static';
  page: PublicPageData;
};

/** 記事ハブのプレビュー入力（記事一覧は描画側で取得） */
export type ArticlesHubPreviewMapped = {
  kind: 'hub';
  title: string;
  slug: string;
  introHtml: string;
};

/** フォームページのプレビュー入力 */
export type FormPagePreviewMapped = {
  kind: 'form';
  form: PublicFormData;
};

/** テーマ描画できる固定ページプレビュー */
export type PageFormPreviewMapped =
  StaticPagePreviewMapped | ArticlesHubPreviewMapped | FormPagePreviewMapped;

/**
 * 固定ページフォーム値をテーマページ props へ写す
 *
 * @param values 管理フォーム値
 */
export function mapPageFormToPreview(
  values: PageFormValues,
): PageFormPreviewMapped {
  return match(values.pageType)
    .with('form', () => ({
      kind: 'form' as const,
      form: mapFormPageToPreview(values),
    }))
    .with('articles', () => ({
      kind: 'hub' as const,
      title: values.title.trim(),
      slug: values.slug.trim(),
      introHtml: values.body,
    }))
    .with('normal', () => ({
      kind: 'static' as const,
      page: {
        title: values.title.trim(),
        slug: values.slug.trim(),
        eyebrow: values.eyebrow.trim() === '' ? null : values.eyebrow.trim(),
        lead: values.lead.trim() === '' ? null : values.lead.trim(),
        heroMediaUrl:
          values.heroMediaPath.trim() === ''
            ? null
            : `/storage/${values.heroMediaPath.trim()}`,
        ctaLabel: values.ctaLabel.trim() === '' ? null : values.ctaLabel.trim(),
        ctaHref: values.ctaHref.trim() === '' ? null : values.ctaHref.trim(),
        body: values.body,
        visibility: values.visibility,
        publishedAt:
          values.publishedAt.trim() === '' ? null : values.publishedAt,
        metaTitle: values.metaTitle.trim() === '' ? null : values.metaTitle,
        metaDescription:
          values.metaDescription.trim() === '' ? null : values.metaDescription,
      },
    }))
    .exhaustive();
}
