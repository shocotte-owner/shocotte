<?php

declare(strict_types=1);

namespace App\Contracts;

/**
 * 管理メディア一覧へ、モジュール側の参照箇所を足す
 */
interface AdminMediaUsageContributor
{
    /**
     * パスごとの参照（type / url / label）
     *
     * @param  list<string> $paths ストレージ相対 path
     * @return array<string, list<array{type: string, url: string, label: string}>>
     */
    public function referencesForPaths(array $paths): array;
}
