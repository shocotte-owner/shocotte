<?php

declare(strict_types=1);

namespace App\Domain\Authorization\Services;

use App\Contracts\ModuleEnablement;
use App\Domain\Authorization\Dto\PermissionCatalogEntry;
use App\Enums\Ability;
use App\Support\ModuleRegistry;

/**
 * 有効な権限カタログの合成（本体 Ability ∪ 有効モジュール）
 */
final class PermissionCatalogComposer
{
    /** @var list<PermissionCatalogEntry>|null */
    private ?array $composedMemo = null;

    /**
     * @param  ModuleRegistry   $registry   モジュール権限カタログ登録
     * @param  ModuleEnablement $enablement 有効モジュール判定
     */
    public function __construct(
        private readonly ModuleRegistry $registry,
        private readonly ModuleEnablement $enablement,
    ) {}

    /**
     * 合成カタログ（本体 Ability を先に、続けて有効モジュール）
     *
     * @return list<PermissionCatalogEntry>
     */
    public function compose(): array
    {
        if ($this->composedMemo !== null) {
            return $this->composedMemo;
        }

        $entries = [];
        $seen = [];

        foreach (Ability::cases() as $ability) {
            $slug = $ability->value;
            $entries[] = new PermissionCatalogEntry(
                slug: $slug,
                parentSlug: $ability->parentSlug(),
            );
            $seen[$slug] = true;
        }

        foreach ($this->registry->permissionCatalogs() as $moduleKey => $catalog) {
            if (! $this->enablement->enabled($moduleKey)) {
                continue;
            }

            foreach ($catalog->entries() as $entry) {
                if (isset($seen[$entry->slug])) {
                    continue;
                }

                $entries[] = $entry;
                $seen[$entry->slug] = true;
            }
        }

        $this->composedMemo = $entries;

        return $entries;
    }

    /**
     * 登録や有効状態が変わったあとに合成をやり直す
     */
    public function forgetMemo(): void
    {
        $this->composedMemo = null;
    }

    /**
     * 合成カタログの slug 一覧
     *
     * @return list<string>
     */
    public function slugValues(): array
    {
        return array_map(
            static fn (PermissionCatalogEntry $entry): string => $entry->slug,
            $this->compose(),
        );
    }

    /**
     * slug の親（無ければ null。カタログ外も null）
     *
     * 親メタは登録済みカタログ全体から見る（無効モジュールの残置付与でも親必須を壊さない）
     *
     * @param  string $slug 権限 slug
     */
    public function parentSlugOf(string $slug): ?string
    {
        $ability = Ability::tryFrom($slug);
        if ($ability !== null) {
            return $ability->parentSlug();
        }

        foreach ($this->registry->permissionCatalogs() as $catalog) {
            foreach ($catalog->entries() as $entry) {
                if ($entry->slug === $slug) {
                    return $entry->parentSlug;
                }
            }
        }

        return null;
    }

    /**
     * 合成カタログに含まれるか
     *
     * @param  string $slug 権限 slug
     */
    public function contains(string $slug): bool
    {
        return in_array($slug, $this->slugValues(), true);
    }
}
