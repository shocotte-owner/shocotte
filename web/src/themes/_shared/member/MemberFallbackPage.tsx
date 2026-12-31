import { memberFallbackPageClass } from '@/themes/_shared/member/memberFallbackPageClass';
import type { ReactNode } from 'react';

/**
 * 会員部品未指定時のページ枠（ヘッダーとの間に余白を取る）
 *
 * @param children 会員フォーム
 */
export function MemberFallbackPage({ children }: { children: ReactNode }) {
  return <div className={memberFallbackPageClass}>{children}</div>;
}
