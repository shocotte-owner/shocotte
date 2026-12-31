import { fetchArticles } from '@/lib/articles';
import { fetchSession } from '@/lib/auth';
import { fetchSettings } from '@/lib/settings';
import { readPreviewDraft } from '@/lib/themePreview/draftStore';
import { EMPTY_ARTICLE_PAGE } from '@/lib/themePreview/emptyArticlePage';
import { canOpenPageThemePreview } from '@/lib/themePreview/guard';
import { mapPageFormToPreview } from '@/lib/themePreview/mapPageFormToPreview';
import { resolveTheme } from '@/themes/_shared/resolveTheme';
import { ThemePreviewShell } from '@/themes/_shared/ThemePreviewShell';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { match } from 'ts-pattern';

/**
 * ハブプレビュー用の公開記事一覧。失敗時は空
 */
async function articlesForHubPreview() {
  try {
    return await fetchArticles();
  } catch {
    return EMPTY_ARTICLE_PAGE;
  }
}

/** 固定ページテーマプレビュー */
export default async function PageThemePreviewPage({
  searchParams,
}: {
  searchParams: Promise<{ draft?: string }>;
}) {
  const session = await fetchSession();
  if (!canOpenPageThemePreview(session)) {
    notFound();
  }

  const { draft: draftId } = await searchParams;
  if (draftId === undefined || draftId === '') {
    notFound();
  }

  const stored = await readPreviewDraft(draftId, 'page');
  if (stored === null) {
    notFound();
  }

  const mapped = mapPageFormToPreview(stored.values);
  const settings = await fetchSettings();
  const theme = await resolveTheme(settings);

  const inner: ReactNode = await match(mapped)
    .with({ kind: 'static' }, (entry) => {
      const Page = theme.pages.staticPage;

      return <Page page={entry.page} />;
    })
    .with({ kind: 'hub' }, async (entry) => {
      const Hub = theme.pages.articlesHub;
      const articles = await articlesForHubPreview();

      return (
        <Hub
          title={entry.title}
          slug={entry.slug}
          introHtml={entry.introHtml}
          articles={articles}
        />
      );
    })
    .with({ kind: 'form' }, (entry) => {
      const Page = theme.pages.formPage;

      return <Page form={entry.form} />;
    })
    .exhaustive();

  return <ThemePreviewShell>{inner}</ThemePreviewShell>;
}
