<?php

declare(strict_types=1);

namespace Tests\Fixtures\LayerRules\Http\Controllers\Api;

use App\Domain\Locale\Actions\ResolveVisitorLocaleAction;
use App\Domain\Locale\Services\PublicLocaleConfigService;

/**
 * Controller への Domain Service 注入検出用 fixture
 */
final readonly class ForbiddenDomainServiceController
{
    /**
     * @param PublicLocaleConfigService  $publicLocale         禁止依存
     * @param ResolveVisitorLocaleAction $resolveVisitorLocale 許可される Action
     */
    public function __construct(
        private PublicLocaleConfigService $publicLocale,
        private ResolveVisitorLocaleAction $resolveVisitorLocale,
    ) {}

    /** 注入が読まれるようにする */
    public function deps(): array
    {
        return [$this->publicLocale, $this->resolveVisitorLocale];
    }
}
