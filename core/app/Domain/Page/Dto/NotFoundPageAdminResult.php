<?php

declare(strict_types=1);

namespace App\Domain\Page\Dto;

/**
 * 管理向け 404 専用ページ
 */
final readonly class NotFoundPageAdminResult
{
    /**
     * @param boolean                    $registered 登録済みか
     * @param array<string, string>|null $title      Title マップ
     * @param array<string, string>|null $body       Body マップ
     */
    public function __construct(
        public bool $registered,
        public ?array $title,
        public ?array $body,
    ) {}
}
