'use client';

import {
  memberAuthLinkHref,
  memberReturnPath,
} from '@/lib/memberAuthEntryRedirect';
import { optionalSafeSameSitePath } from '@/lib/memberIntendedPath';
import type { PublicLocaleRoutingConfig } from '@/lib/publicLocaleRoutingConfig';
import { createContext, useContext } from 'react';

/** 公開サイト内で共有する認証後の戻り先 */
export type MemberReturnContext = {
  returnPath: string | null;
  config: PublicLocaleRoutingConfig;
};
export const MemberReturnPathContext =
  createContext<MemberReturnContext | null>(null);

/** 明示した戻り先を優先し、未指定なら公開サイト共通の戻り先を返す */
export function useMemberReturnPath(raw: string | null): string | null {
  const context = useContext(MemberReturnPathContext);
  if (context === null) return optionalSafeSameSitePath(raw);
  return raw === null
    ? context.returnPath
    : memberReturnPath(raw, context.config);
}

/** 公開共通リンクの認証画面に戻り先を付ける */
export function useMemberAuthLinkHref(href: string): string {
  const context = useContext(MemberReturnPathContext);
  return context === null
    ? href
    : memberAuthLinkHref(href, context.returnPath, context.config);
}
