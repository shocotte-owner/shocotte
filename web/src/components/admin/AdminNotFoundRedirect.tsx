'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

/**
 * 管理画面の存在しない URL を開いたとき、表示された時点で指定先へ置き換えて移動する
 *
 * @param props.href 移動先（管理パスを含む）
 */
export default function AdminNotFoundRedirect({ href }: { href: string }) {
  const router = useRouter();

  useEffect(() => {
    router.replace(href);
  }, [router, href]);

  return null;
}
