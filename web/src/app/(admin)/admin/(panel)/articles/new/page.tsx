import { ArticleForm } from '@/components/admin/ArticleForm';

/** 新規記事フォームは常に動的レンダリング */
export const dynamic = 'force-dynamic';

/** 記事新規作成ページ */
export default function NewArticlePage() {
  return <ArticleForm />;
}
