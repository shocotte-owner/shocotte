/** Core `NotFoundPage::Slug` と同値（公開 resolve には出ない） */
export const PUBLIC_NOT_FOUND_PAGE_SLUG = 'cms-not-found';

/**
 * 複数セグメントの欠け URL を `(site)/resolve` へ寄せるときの内部 slug
 * （単一の `/cms-not-found` と同じ欠け処理に乗せる）
 */
export const PUBLIC_MISSING_PATH_RESOLVE_SLUG = PUBLIC_NOT_FOUND_PAGE_SLUG;
