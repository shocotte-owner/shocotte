import { fetchSession } from '@/lib/auth';
import { fetchSettings } from '@/lib/settings';
import { readPreviewDraft } from '@/lib/themePreview/draftStore';
import { canOpenThemePreview } from '@/lib/themePreview/guard';
import { mapArticleFormToPreview } from '@/lib/themePreview/mapArticleFormToPreview';
import { resolveArticleBackNav } from '@/themes/_shared/loaders/articleBackNav';
import { resolveTheme } from '@/themes/_shared/resolveTheme';
import { ThemePreviewShell } from '@/themes/_shared/ThemePreviewShell';
import { notFound } from 'next/navigation';

/** 記事テーマプレビュー */
export default async function ArticleThemePreviewPage({
  searchParams,
}: {
  searchParams: Promise<{ draft?: string }>;
}) {
  const session = await fetchSession();
  if (!canOpenThemePreview(session, 'articles.manage')) {
    notFound();
  }

  const { draft: draftId } = await searchParams;
  if (draftId === undefined || draftId === '') {
    notFound();
  }

  const stored = await readPreviewDraft(draftId, 'article');
  if (stored === null) {
    notFound();
  }

  const settings = await fetchSettings();
  const theme = await resolveTheme(settings);
  const Page = theme.pages.articleDetail;
  const article = mapArticleFormToPreview(
    stored.values,
    stored.categoryLabel,
    stored.tagLabel,
  );
  const backNav = await resolveArticleBackNav(undefined);

  return (
    <ThemePreviewShell>
      <Page
        article={article}
        backHref={backNav.backHref}
        backLabel={backNav.backLabel}
      />
    </ThemePreviewShell>
  );
}
