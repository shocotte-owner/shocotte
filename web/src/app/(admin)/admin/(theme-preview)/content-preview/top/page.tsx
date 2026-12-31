import { fetchSession } from '@/lib/auth';
import { fetchSettings } from '@/lib/settings';
import { readPreviewDraft } from '@/lib/themePreview/draftStore';
import { canOpenThemePreview } from '@/lib/themePreview/guard';
import {
  renderTopSectionsPreview,
  tryRenderTopPageModePreview,
} from '@/lib/themePreview/topPreviewRender';
import { resolveTheme } from '@/themes/_shared/resolveTheme';
import { ThemePreviewShell } from '@/themes/_shared/ThemePreviewShell';
import { notFound } from 'next/navigation';

/** TOP ページテーマプレビュー */
export default async function TopThemePreviewPage({
  searchParams,
}: {
  searchParams: Promise<{ draft?: string }>;
}) {
  const session = await fetchSession();
  if (!canOpenThemePreview(session, 'top.manage')) {
    notFound();
  }

  const { draft: draftId } = await searchParams;
  if (draftId === undefined || draftId === '') {
    notFound();
  }

  const stored = await readPreviewDraft(draftId, 'top');
  if (stored === null) {
    notFound();
  }

  const settings = await fetchSettings();
  const pageModeInner = await tryRenderTopPageModePreview(
    stored.values,
    settings,
  );
  if (pageModeInner !== null) {
    return <ThemePreviewShell>{pageModeInner}</ThemePreviewShell>;
  }

  const theme = await resolveTheme(settings);
  const inner = await renderTopSectionsPreview(
    stored.values,
    settings,
    theme.pages.topPage,
  );

  return <ThemePreviewShell>{inner}</ThemePreviewShell>;
}
