import {
  type NavHrefSuggestion,
  loadNavHrefSuggestions,
} from '@/components/admin/nav-settings/navHrefSuggestions';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { useEffect, useState } from 'react';

/** ナビ URL サジェストを 1 回ロードする */
export function useNavHrefSuggestions(): NavHrefSuggestion[] {
  const { t } = useAdminI18n();
  const [suggestions, setSuggestions] = useState<NavHrefSuggestion[]>([]);

  useEffect(() => {
    let cancelled = false;
    void loadNavHrefSuggestions(t).then((next) => {
      if (!cancelled) {
        setSuggestions(next);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [t]);

  return suggestions;
}
