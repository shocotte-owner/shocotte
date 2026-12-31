<?php

declare(strict_types=1);

namespace App\Domain\Page\Actions;

use App\Domain\Page\Dto\NotFoundPageAdminResult;
use App\Domain\Page\Services\NotFoundPageService;

/**
 * 管理向け 404 専用ページを読み取る
 */
final readonly class LoadAdminNotFoundPageAction
{
    /**
     * @param NotFoundPageService $notFoundPages Not-found page service
     */
    public function __construct(
        private NotFoundPageService $notFoundPages,
    ) {}

    /**
     * 登録状態と title / body を返す
     */
    public function execute(): NotFoundPageAdminResult
    {
        return $this->notFoundPages->loadAdmin();
    }
}
