import type { Ability } from '@/lib/types';

/** ability で出し分ける管理リンク */
export interface AdminAbilityLink {
  href: string;
  ability?: Ability;
  anyOfAbilities?: readonly Ability[];
}

/**
 * リンクを現在の ability で残す
 *
 * ability も anyOfAbilities も無いリンクは残す
 *
 * @param links 候補
 * @param abilities 操作者の ability
 */
export function visibleAdminLinks<T extends AdminAbilityLink>(
  links: readonly T[],
  abilities: readonly Ability[],
): T[] {
  return links.filter((link) => {
    if (link.anyOfAbilities !== undefined) {
      return link.anyOfAbilities.some((ability) => abilities.includes(ability));
    }

    if (link.ability !== undefined) {
      return abilities.includes(link.ability);
    }

    return true;
  });
}

/**
 * ハブカード用に、文言キーがあるリンクだけ残す
 *
 * @param links 候補
 * @param abilities 操作者の ability
 */
export function visibleAdminHubLinks<
  T extends AdminAbilityLink & {
    titleKey?: string;
    descriptionKey?: string;
  },
>(
  links: readonly T[],
  abilities: readonly Ability[],
): Array<T & { titleKey: string; descriptionKey: string }> {
  return visibleAdminLinks(links, abilities).filter(
    (link): link is T & { titleKey: string; descriptionKey: string } =>
      typeof link.titleKey === 'string' &&
      typeof link.descriptionKey === 'string',
  );
}
