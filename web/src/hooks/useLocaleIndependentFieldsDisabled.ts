import { useContentEditLocale } from '@/hooks/useContentEditLocale';
import { localeIndependentFieldsDisabled } from '@/lib/localeIndependentFieldsDisabled';

/**
 * locale 非依存フィールド用の disabled（保存中または非主言語編集時）
 *
 * @param busy 保存・読込中など操作不可のとき true
 */
export function useLocaleIndependentFieldsDisabled(busy = false): boolean {
  const { showSwitcher, editLocale, primaryLocale } = useContentEditLocale();

  return localeIndependentFieldsDisabled({
    busy,
    showSwitcher,
    editLocale,
    primaryLocale,
  });
}
