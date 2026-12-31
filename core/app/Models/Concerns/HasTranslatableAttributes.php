<?php

declare(strict_types=1);

namespace App\Models\Concerns;

/**
 * 公開多言語の locale マップとして保存する属性一覧
 */
trait HasTranslatableAttributes
{
    /**
     * @return list<string> snake_case の DB 属性名
     */
    public static function translatableAttributeNames(): array
    {
        /** @var list<string> */
        return static::$translatableAttributes;
    }
}
