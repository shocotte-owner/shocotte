<?php

declare(strict_types=1);

namespace Tests\Fixtures\LayerRules\Domain\Locale\Actions;

use App\Domain\Locale\Services\PublicLocaleConfigService;

/**
 * Action が Service のみ注入する許可 fixture
 */
final class AllowedActionDependsOnService
{
    /**
     * @param PublicLocaleConfigService $publicLocaleConfig 公開 locale
     */
    public function __construct(
        private PublicLocaleConfigService $publicLocaleConfig,
    ) {}

    /** 注入が読まれるようにする */
    public function config(): PublicLocaleConfigService
    {
        return $this->publicLocaleConfig;
    }
}
