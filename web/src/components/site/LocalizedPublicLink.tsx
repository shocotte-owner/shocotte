'use client';

import { useLocalizedPublicHref } from '@/hooks/useLocalizedPublicHref';
import { useMemberAuthLinkHref } from '@/hooks/useMemberReturnPath';
import Link from 'next/link';
import type { ComponentProps, ReactNode } from 'react';

/** next/link の href */
type LocalizedPublicLinkProps = ComponentProps<typeof Link>;

/**
 * href を文字列にする
 *
 * @param href Link の href
 */
function hrefToString(href: LocalizedPublicLinkProps['href']): string {
  if (typeof href === 'string') {
    return href;
  }

  const path = href.pathname ?? '/';
  const search = href.search ?? '';
  const hash = href.hash ?? '';

  return `${path}${search}${hash}`;
}

/**
 * 公開同一サイト向け Link。訪問者 locale を付けて渡す
 *
 * クライアント境界の子として使う（このファイルに use client は付けない）
 */
export function LocalizedPublicLink({
  href,
  ...props
}: LocalizedPublicLinkProps) {
  const authHref = useMemberAuthLinkHref(hrefToString(href));
  const localized = useLocalizedPublicHref(authHref);

  return <Link {...props} href={localized} />;
}

/**
 * 会員ログイン画面への公開リンク
 *
 * @param children リンク文言
 * @param redirect ログイン後の戻り先（同一サイト path。未指定ならログイン画面の既定）
 */
export function MemberLoginPageLink({
  children,
  redirect,
}: {
  children: ReactNode;
  redirect?: string;
}) {
  const href =
    redirect !== undefined && redirect !== ''
      ? `/member/login?redirect=${encodeURIComponent(redirect)}`
      : '/member/login';

  return (
    <LocalizedPublicLink href={href} className='text-accent hover:underline'>
      {children}
    </LocalizedPublicLink>
  );
}
