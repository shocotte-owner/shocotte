<?php

declare(strict_types=1);

namespace App\Domain\PublicSite\Actions;

use App\Domain\PublicSite\Dto\PublicSiteViewer;
use App\Domain\PublicSite\Dto\TopPageContent;
use App\Domain\PublicSite\Services\TopPageResolutionService;

/**
 * 公開TOPページ解決
 */
final readonly class ResolveTopPageAction
{
    /**
     * @param TopPageResolutionService $service TOPページ解決
     */
    public function __construct(private TopPageResolutionService $service) {}

    /**
     * @param PublicSiteViewer $viewer 閲覧者
     */
    public function execute(PublicSiteViewer $viewer): TopPageContent
    {
        return $this->service->resolve($viewer);
    }
}
