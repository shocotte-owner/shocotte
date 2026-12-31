<?php

declare(strict_types=1);

namespace Tests\Fixtures\LayerRules\Domain\Locale\Actions;

use App\Domain\Locale\Actions\ResolveVisitorLocaleAction;
use App\Domain\Locale\Services\PublicLocaleConfigService;

/**
 * Action→Action 依存検出用 fixture
 */
final readonly class ForbiddenActionDependsOnAction
{
    /**
     * @param ResolveVisitorLocaleAction $resolveVisitorLocale 禁止依存
     * @param PublicLocaleConfigService  $publicLocaleConfig   許可される Service
     */
    public function __construct(
        private ResolveVisitorLocaleAction $resolveVisitorLocale,
        private PublicLocaleConfigService $publicLocaleConfig,
    ) {}

    /** 注入が読まれるようにする */
    public function deps(): array
    {
        return [$this->resolveVisitorLocale, $this->publicLocaleConfig];
    }
}
