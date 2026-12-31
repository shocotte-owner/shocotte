import { storeAdminFlash } from '@/lib/adminFlash';
import type { AdminTranslateFn } from '@/lib/adminI18nHelpers';
import { apiGet, apiMutate } from '@/lib/browserClient';
import type { AdminNotFoundPageWire } from '@/lib/notFoundPageSettings';
import { localeMapToSettingsStorageWire } from '@/lib/translatableContent';
import { match } from 'ts-pattern';

/** 編集中 locale 向けの見出しプレースホルダ */
export function notFoundPageTitlePlaceholder(
  t: AdminTranslateFn,
  editLocale: string,
): string {
  return match(editLocale)
    .with('en', () => t('ui.settings.notFoundPageTitlePlaceholderEn'))
    .otherwise(() => t('ui.settings.notFoundPageTitlePlaceholderJa'));
}

/** 編集中 locale 向けの本文プレースホルダ */
export function notFoundPageBodyPlaceholder(
  t: AdminTranslateFn,
  editLocale: string,
): string {
  return match(editLocale)
    .with('en', () => t('ui.settings.notFoundPageBodyPlaceholderEn'))
    .otherwise(() => t('ui.settings.notFoundPageBodyPlaceholderJa'));
}

/** 管理 API から 404 専用ページを読む */
export async function fetchAdminNotFoundPage(): Promise<AdminNotFoundPageWire> {
  return apiGet<AdminNotFoundPageWire>('/admin/settings/not-found-page');
}

/** 404 専用ページを保存する */
export async function saveAdminNotFoundPage(
  titleMap: Record<string, string>,
  bodyMap: Record<string, string>,
  i18nEnabled: boolean,
  primaryLocale: string,
): Promise<AdminNotFoundPageWire | null> {
  return apiMutate<AdminNotFoundPageWire>(
    'PUT',
    '/admin/settings/not-found-page',
    {
      title: localeMapToSettingsStorageWire(
        titleMap,
        i18nEnabled,
        primaryLocale,
      ),
      body: localeMapToSettingsStorageWire(bodyMap, i18nEnabled, primaryLocale),
    },
  );
}

/** 404 専用登録を削除する */
export async function clearAdminNotFoundPage(): Promise<void> {
  await apiMutate('DELETE', '/admin/settings/not-found-page');
}

/** 保存成功 flash */
export function flashNotFoundPageSaved(t: AdminTranslateFn): void {
  storeAdminFlash(t('ui.flash.saved'));
}

/** 既定に戻した flash */
export function flashNotFoundPageCleared(t: AdminTranslateFn): void {
  storeAdminFlash(t('ui.flash.notFoundPageCleared'));
}
