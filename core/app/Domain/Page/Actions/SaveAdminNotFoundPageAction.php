<?php

declare(strict_types=1);

namespace App\Domain\Page\Actions;

use App\Domain\Page\Dto\NotFoundPageAdminResult;
use App\Domain\Page\Services\NotFoundPageService;

/**
 * 管理向け 404 専用ページを保存する
 */
final readonly class SaveAdminNotFoundPageAction
{
    /**
     * @param NotFoundPageService $notFoundPages Not-found page service
     */
    public function __construct(
        private NotFoundPageService $notFoundPages,
    ) {}

    /**
     * title / body を保存する
     *
     * @param mixed $title Title（string または locale マップ）
     * @param mixed $body  Body（string または locale マップ）
     */
    public function execute(mixed $title, mixed $body): NotFoundPageAdminResult
    {
        return $this->notFoundPages->save($title, $body);
    }
}
