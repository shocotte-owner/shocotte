import { useAdminBasePath } from '@/components/admin/AdminBasePathProvider';
import { adminHref } from '@/lib/adminPath';
import Link from 'next/link';
import type { ComponentProps } from 'react';

/**
 * 管理画面内 Link。href は `/admin/...` 正規形で渡し、実行時にベースパスへ変換する
 */
export function AdminLink({
  href,
  ...props
}: Omit<ComponentProps<typeof Link>, 'href'> & { href: string }) {
  const basePath = useAdminBasePath();

  return <Link href={adminHref(href, basePath)} {...props} />;
}
