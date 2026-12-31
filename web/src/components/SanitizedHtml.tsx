import { useSanitizedHtml } from '@/hooks/useSanitizedHtml';

/**
 * 管理・公開の Client Component で保存済み HTML を安全に表示する
 */
export function SanitizedHtml({
  html,
  className,
}: {
  html: string | null | undefined;
  className?: string;
}) {
  const safeHtml = useSanitizedHtml(html);

  if (safeHtml.trim() === '') {
    return null;
  }

  return (
    <div className={className} dangerouslySetInnerHTML={{ __html: safeHtml }} />
  );
}
