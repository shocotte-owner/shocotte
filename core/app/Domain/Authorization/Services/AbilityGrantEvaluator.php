<?php

declare(strict_types=1);

namespace App\Domain\Authorization\Services;

/**
 * 付与済み ability 一覧に対する親必須の解釈
 *
 * サブは親が付与されているときだけ有効。親無しのサブだけでは不可。
 * 親の解決は合成権限カタログ（本体 Ability ∪ 有効モジュール）による
 */
final class AbilityGrantEvaluator
{
    /**
     * @param  PermissionCatalogComposer $catalogComposer 親 slug の解決
     */
    public function __construct(
        private PermissionCatalogComposer $catalogComposer,
    ) {}

    /**
     * 実効 ability 一覧（孤児サブを除く）
     *
     * @param  list<string> $granted ロール等から得た slug 一覧
     * @return list<string>
     */
    public function effective(array $granted): array
    {
        $set = array_fill_keys($granted, true);
        $effective = [];

        foreach ($granted as $slug) {
            if (! $this->isEffectiveSlug($slug, $set)) {
                continue;
            }

            $effective[] = $slug;
        }

        return $effective;
    }

    /**
     * 指定 ability を行使できるか
     *
     * @param  list<string> $granted ロール等から得た slug 一覧
     * @param  string       $ability 判定対象 slug
     */
    public function allows(array $granted, string $ability): bool
    {
        return in_array($ability, $this->effective($granted), true);
    }

    /**
     * @param  string              $slug 判定対象
     * @param  array<string, true> $set  付与集合
     */
    private function isEffectiveSlug(string $slug, array $set): bool
    {
        if (! isset($set[$slug])) {
            return false;
        }

        $parentSlug = $this->catalogComposer->parentSlugOf($slug);
        if ($parentSlug === null) {
            return true;
        }

        return isset($set[$parentSlug]);
    }
}
