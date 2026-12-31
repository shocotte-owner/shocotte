import type { AdminTranslateFn } from '@/lib/adminI18nHelpers';
import type { RbacPermission } from '@/modules/rbac/types';

/**
 * Ability slug を i18n キー用に変換する（ドットをアンダースコアへ）
 *
 * @param slug 権限 slug（例: articles.manage）
 */
export function abilityI18nKey(slug: string): string {
  return slug.replaceAll('.', '_');
}

/**
 * 権限の翻訳候補。Core は RBAC 辞書、モジュール権限は slug 先頭のモジュール辞書も見る
 *
 * @param slug 権限 slug
 * @param field 翻訳対象フィールド
 */
function abilityTranslationKeys(
  slug: string,
  field: 'label' | 'description',
): string[] {
  const abilityKey = abilityI18nKey(slug);
  const keys = [`ui.rbac.abilities.${abilityKey}.${field}`];
  const moduleKey = slug.split('.')[0];

  if (moduleKey !== undefined && moduleKey !== '') {
    keys.push(`ui.${moduleKey}.abilities.${abilityKey}.${field}`);
  }

  return keys;
}

/** 管理 UI 辞書から最初に見つかった権限文言を返す */
function translatedAbilityText(
  t: AdminTranslateFn,
  slug: string,
  field: 'label' | 'description',
): string | null {
  for (const key of abilityTranslationKeys(slug, field)) {
    const translated = t(key);
    if (translated !== key) {
      return translated;
    }
  }

  return null;
}

/**
 * 権限の論理名。管理 locale の i18n を優先し、無ければ Wire の name
 *
 * @param t 管理 UI 翻訳
 * @param permission 権限マスタ
 */
export function permissionLabel(
  t: AdminTranslateFn,
  permission: RbacPermission,
): string {
  return translatedAbilityText(t, permission.slug, 'label') ?? permission.name;
}

/**
 * 権限の短い説明。管理 locale の i18n を優先し、無ければ Wire の description
 *
 * @param t 管理 UI 翻訳
 * @param permission 権限マスタ
 */
export function permissionDescription(
  t: AdminTranslateFn,
  permission: RbacPermission,
): string {
  return (
    translatedAbilityText(t, permission.slug, 'description') ??
    permission.description
  );
}
