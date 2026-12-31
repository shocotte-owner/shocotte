<?php

declare(strict_types=1);

namespace App\Domain\PublicSite\Enums;

/**
 * TOP セクションの種別（コンテンツ型。テーマの見た目ではない）
 */
enum TopSectionType: string
{
    case Html = 'html';
    case Articles = 'articles';

    /**
     * 保存 JSON（camelCase Wire）で必須のキー
     *
     * @return list<string>
     */
    public function requiredWireKeys(): array
    {
        return match ($this) {
            self::Html => ['id', 'type', 'bodyHtml'],
            self::Articles => ['id', 'type'],
        };
    }

    /**
     * 保存 JSON で任意のキー（必須と合わせて許可集合）
     *
     * @return list<string>
     */
    public function optionalWireKeys(): array
    {
        return match ($this) {
            self::Html => [],
            self::Articles => ['limit'],
        };
    }
}
