import type { ArticleFormValues } from '@/components/admin/article-form/articleFormTypes';
import type { Article } from '@/lib/types';

/**
 * 記事フォーム値を公開記事詳細 props へ写す
 *
 * @param values 管理フォーム値
 * @param categoryLabel 代表カテゴリ名（未設定は空文字）
 * @param tagLabel 代表タグ名（未設定は空文字）
 */
export function mapArticleFormToPreview(
  values: ArticleFormValues,
  categoryLabel: string,
  tagLabel: string,
): Article {
  const title = values.title.trim();
  const slug = values.slug.trim();

  return {
    id: values.id ?? 0,
    title,
    slug,
    excerpt: values.excerpt.trim() === '' ? null : values.excerpt,
    visibility: values.visibility,
    publishedAt: values.publishedAt.trim() === '' ? null : values.publishedAt,
    categoryLabel,
    tagLabel,
    body: values.body,
    metaTitle: values.metaTitle.trim() === '' ? null : values.metaTitle,
    metaDescription:
      values.metaDescription.trim() === '' ? null : values.metaDescription,
  };
}
