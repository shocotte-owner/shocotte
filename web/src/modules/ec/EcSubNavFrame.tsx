import { EcSubNav } from '@/modules/ec/EcSubNav';
import type { ReactNode } from 'react';

/** EC 横サブナビ付きのページ枠 */
export function EcSubNavFrame({ children }: { children: ReactNode }) {
  return (
    <div className='space-y-6 print:space-y-0'>
      <div className='print:hidden'>
        <EcSubNav />
      </div>
      {children}
    </div>
  );
}
