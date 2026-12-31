<?php

declare(strict_types=1);

namespace App\Models\Concerns;

/**
 * API Wire In の camel→snake 変換キーを Model が提供する
 */
interface MapsApiWireInput
{
    /**
     * @return list<string>
     */
    public static function apiWireInputKeys(): array;
}
