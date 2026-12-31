<?php

declare(strict_types=1);

namespace App\Domain\PublicSite\Actions;

use App\Domain\PublicSite\Dto\PublicSiteViewer;
use App\Domain\PublicSite\Dto\ResolvedPublicContent;
use App\Domain\PublicSite\Services\PublicContentResolutionService;

/**
 * 公開slugの統合解決
 */
final readonly class ResolvePublicContentAction
{
    /**
     * @param PublicContentResolutionService $service 公開slug解決
     */
    public function __construct(private PublicContentResolutionService $service) {}

    /**
     * @param string           $slug   URL slug
     * @param PublicSiteViewer $viewer 閲覧者
     */
    public function execute(
        string $slug,
        PublicSiteViewer $viewer,
    ): ?ResolvedPublicContent {
        return $this->service->resolve($slug, $viewer);
    }
}
