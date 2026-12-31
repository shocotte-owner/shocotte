import { PublicSiteNotFoundDefaultBody } from '@/components/site/PublicSiteNotFoundDefaultBody';
import { fetchSession } from '@/lib/auth';
import { canOpenThemePreview } from '@/lib/themePreview/guard';
import { ThemePreviewShell } from '@/themes/_shared/ThemePreviewShell';
import { notFound } from 'next/navigation';

/** 未登録 404 の管理プレビュー（公開既定文言と同じ） */
export default async function NotFoundDefaultThemePreviewPage() {
  const session = await fetchSession();
  if (!canOpenThemePreview(session, 'settings.manage')) {
    notFound();
  }

  return (
    <ThemePreviewShell>
      <PublicSiteNotFoundDefaultBody />
    </ThemePreviewShell>
  );
}
