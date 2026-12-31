<?php

declare(strict_types=1);

namespace App\Domain\Page\Actions;

use App\Domain\Page\Dto\NotFoundPagePublicResult;
use App\Domain\Page\Services\NotFoundPageService;

/**
 * 公開向け 404 専用ページを読み取る
 */
final readonly class LoadPublicNotFoundPageAction
{
    /**
     * @param NotFoundPageService $notFoundPages Not-found page service
     */
    public function __construct(
        private NotFoundPageService $notFoundPages,
    ) {}

    /**
     * 登録済みなら解決結果。未登録は null
     *
     * @param string|null $visitorLocale 訪問者 locale
     */
    public function execute(?string $visitorLocale): ?NotFoundPagePublicResult
    {
        return $this->notFoundPages->loadPublic($visitorLocale);
    }
}
