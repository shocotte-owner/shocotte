<?php

declare(strict_types=1);

namespace Tests\Fixtures\LayerRules\Http\Controllers\Api;

use App\Domain\Locale\Actions\ResolveVisitorLocaleAction;

/**
 * Controller が Action のみ注入する許可 fixture
 */
final class AllowedActionOnlyController
{
    /**
     * @param ResolveVisitorLocaleAction $resolveVisitorLocale 訪問者 locale
     */
    public function __construct(
        private ResolveVisitorLocaleAction $resolveVisitorLocale,
    ) {}

    /** 注入が読まれるようにする */
    public function localeAction(): ResolveVisitorLocaleAction
    {
        return $this->resolveVisitorLocale;
    }
}
