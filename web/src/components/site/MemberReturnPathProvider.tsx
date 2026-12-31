import { MemberReturnPathContext } from '@/hooks/useMemberReturnPath';
import { usePublicI18n } from '@/hooks/usePublicI18n';
import { memberReturnPathForPage } from '@/lib/memberAuthEntryRedirect';
import type { PublicLocaleRoutingConfig } from '@/lib/publicLocaleRoutingConfig';
import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

const STORAGE_KEY = 'shocotte.memberReturnPath';

/** タブ内の戻り先を読み取る。保存が禁止されている環境では null */
function readReturnPath(): string | null {
  try {
    return window.sessionStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

/** 公開サイト共通で現在地を保持し、認証画面の間は戻り先を維持する */
export function MemberReturnPathProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const params = useSearchParams();
  const i18n = usePublicI18n();
  const [previous, setPrevious] = useState<string | null>(null);
  const remembered = useRef<string | null>(null);
  const config: PublicLocaleRoutingConfig = {
    i18nEnabled: i18n.i18nEnabled,
    primaryLocale: i18n.primaryLocale,
    availableLocales: i18n.availableLocales.map((item) => item.code),
  };
  const location = `${pathname}?${params.toString()}`;
  const returnPath = memberReturnPathForPage(location, previous, config);
  const localeCodes = config.availableLocales.join(',');

  useEffect(() => {
    const routingConfig = {
      i18nEnabled: i18n.i18nEnabled,
      primaryLocale: i18n.primaryLocale,
      availableLocales: localeCodes.split(','),
    };
    const next = memberReturnPathForPage(
      `${window.location.pathname}${window.location.search}${window.location.hash}`,
      remembered.current ?? readReturnPath(),
      routingConfig,
    );
    remembered.current = next;
    setPrevious(next);
    try {
      if (next === null) window.sessionStorage.removeItem(STORAGE_KEY);
      else window.sessionStorage.setItem(STORAGE_KEY, next);
    } catch {
      // 保存が禁止されている場合も、同じ画面遷移では React の状態で保持する
    }
  }, [location, i18n.i18nEnabled, i18n.primaryLocale, localeCodes]);

  return (
    <MemberReturnPathContext.Provider value={{ returnPath, config }}>
      {children}
    </MemberReturnPathContext.Provider>
  );
}
