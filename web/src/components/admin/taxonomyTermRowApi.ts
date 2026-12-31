import { getApiErrorState } from '@/hooks/useAdminList';
import { storeAdminFlash } from '@/lib/adminFlash';
import { apiMutate } from '@/lib/browserClient';
import { formAlertBanner } from '@/lib/formAlertBanner';
import {
  taxonomyNameMapToWire,
  type TaxonomyNameMap,
} from '@/lib/taxonomyTranslatable';

/** 管理画面の翻訳関数 */
type AdminTranslate = (key: string) => string;

/** ターム更新の API 呼び出し */
export async function saveTaxonomyTerm({
  kind,
  termId,
  editNameMap,
  slug,
  i18nEnabled,
  primaryLocale,
  t,
}: {
  kind: 'categories' | 'tags';
  termId: number;
  editNameMap: TaxonomyNameMap;
  slug: string;
  i18nEnabled: boolean;
  primaryLocale: string;
  t: AdminTranslate;
}): Promise<void> {
  await apiMutate('PUT', `/admin/taxonomy/${kind}/${termId}`, {
    name: taxonomyNameMapToWire(editNameMap, i18nEnabled, primaryLocale),
    slug: slug.trim(),
  });
  storeAdminFlash(t('ui.flash.saved'));
}

/** ターム削除の API 呼び出し */
export async function deleteTaxonomyTerm({
  kind,
  termId,
  t,
}: {
  kind: 'categories' | 'tags';
  termId: number;
  t: AdminTranslate;
}): Promise<void> {
  await apiMutate('DELETE', `/admin/taxonomy/${kind}/${termId}`);
  storeAdminFlash(t('ui.flash.deleted'));
}

/** ターム更新エラーをフィールドエラーへ投影する */
export function parseTaxonomyTermSaveError(
  err: unknown,
  t: AdminTranslate,
): {
  fieldErrors: Record<string, string>;
  banner: string;
} {
  const parsed = getApiErrorState(err, t);

  return {
    fieldErrors: parsed.fieldErrors,
    banner: formAlertBanner(parsed.banner, parsed.fieldErrors) ?? '',
  };
}

/** ターム削除エラーのバナー文言 */
export function taxonomyTermDeleteErrorBanner(
  err: unknown,
  t: AdminTranslate,
): string {
  return getApiErrorState(err, t).banner;
}
