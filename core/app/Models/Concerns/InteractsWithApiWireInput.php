<?php

declare(strict_types=1);

namespace App\Models\Concerns;

/**
 * API Wire In で camel→snake 変換する入力キー（fillable 起点）
 *
 * Model が $apiWireExcept / $apiWireExtra を任意で定義する。未定義なら fillable のみ。
 */
trait InteractsWithApiWireInput
{
    /**
     * @return list<string>
     */
    public static function apiWireInputKeys(): array
    {
        $instance = new self;

        /** @var list<string> $except */
        $except = property_exists(static::class, 'apiWireExcept') ? static::$apiWireExcept : [];
        /** @var list<string> $extra */
        $extra = property_exists(static::class, 'apiWireExtra') ? static::$apiWireExtra : [];

        /** @var list<string> */
        return array_values([
            ...array_values(array_diff($instance->getFillable(), $except)),
            ...$extra,
        ]);
    }
}
