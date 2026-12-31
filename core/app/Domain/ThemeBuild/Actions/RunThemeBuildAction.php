<?php

declare(strict_types=1);

namespace App\Domain\ThemeBuild\Actions;

use App\Domain\ThemeBuild\Dto\PreparedThemeBuild;
use App\Domain\ThemeBuild\Services\ThemeBuildPreparationService;

/**
 * テーマビルドの実行
 */
final readonly class RunThemeBuildAction
{
    /**
     * @param ThemeBuildPreparationService $service 分離ビルドと検証
     */
    public function __construct(private ThemeBuildPreparationService $service) {}

    /** 公開切替を伴わないテーマビルド・検証を実行する */
    public function execute(): PreparedThemeBuild
    {
        return $this->service->prepare();
    }
}
