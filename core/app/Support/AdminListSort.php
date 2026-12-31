<?php

declare(strict_types=1);

namespace App\Support;

use Illuminate\Support\Str;

/** 管理一覧の sort / dir ホワイトリスト解決 */
final class AdminListSort
{
    /**
     * 検証済みの orderBy 引数を返す
     *
     * @param  string|null  $sort            要求ソート列
     * @param  string|null  $dir             要求ソート方向
     * @param  list<string> $sortableColumns 許可列
     * @param  string       $defaultColumn   フォールバック列
     * @param  'asc'|'desc' $defaultDir      フォールバック方向
     * @return array{0: string, 1: 'asc'|'desc'}
     */
    public static function resolve(
        ?string $sort,
        ?string $dir,
        array $sortableColumns,
        string $defaultColumn,
        string $defaultDir = 'desc',
    ): array {
        $column = self::columnFromWire($sort, $sortableColumns);
        if ($sort !== null && $sort !== '' && $column === null) {
            return [$defaultColumn, $defaultDir];
        }

        $resolvedDir = in_array($dir, ['asc', 'desc'], true) ? $dir : $defaultDir;

        return [$column ?? $defaultColumn, $resolvedDir];
    }

    /**
     * Wire の camel を許可列（snake）へ写す。snake の sort は写さない
     *
     * @param  string|null  $sort            要求ソート列
     * @param  list<string> $sortableColumns 許可列
     */
    private static function columnFromWire(?string $sort, array $sortableColumns): ?string
    {
        if ($sort === null || $sort === '') {
            return null;
        }

        foreach ($sortableColumns as $column) {
            if ($sort === Str::camel($column)) {
                return $column;
            }
        }

        return null;
    }
}
