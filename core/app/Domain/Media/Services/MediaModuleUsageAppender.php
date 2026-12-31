<?php

declare(strict_types=1);

namespace App\Domain\Media\Services;

use App\Contracts\AdminMediaUsageContributor;

/**
 * 有効モジュールが足すメディア参照を集める
 */
final class MediaModuleUsageAppender
{
    /**
     * @param iterable<AdminMediaUsageContributor> $contributors モジュールの参照収集
     */
    public function __construct(
        private iterable $contributors,
    ) {}

    /**
     * パスごとの参照をモジュールから集める
     *
     * @param  list<string> $paths ストレージ相対 path
     * @return array<string, list<array{type: string, url: string, label: string}>>
     */
    public function groupsFor(array $paths): array
    {
        /** @var array<string, list<array{type: string, url: string, label: string}>> $groups */
        $groups = [];
        foreach ($this->contributors as $contributor) {
            foreach ($contributor->referencesForPaths($paths) as $path => $entries) {
                $groups[$path] = [...($groups[$path] ?? []), ...$entries];
            }
        }

        return $groups;
    }
}
