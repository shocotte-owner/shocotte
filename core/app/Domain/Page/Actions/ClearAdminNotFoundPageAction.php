<?php

declare(strict_types=1);

namespace App\Domain\Page\Actions;

use App\Domain\Page\Services\NotFoundPageService;

/**
 * 管理向け 404 専用ページを削除する
 */
final readonly class ClearAdminNotFoundPageAction
{
    /**
     * @param NotFoundPageService $notFoundPages Not-found page service
     */
    public function __construct(
        private NotFoundPageService $notFoundPages,
    ) {}

    /**
     * 専用行を削除して未登録にする
     */
    public function execute(): void
    {
        $this->notFoundPages->clear();
    }
}
