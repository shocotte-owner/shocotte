<?php

declare(strict_types=1);

namespace App\Domain\Setting\Actions;

use App\Domain\Setting\Dto\AdminSettingData;
use App\Domain\Setting\Services\SettingReadService;
use Illuminate\Support\Collection;

/**
 * 管理 TOP ページ設定一覧（TOP キーのみ）
 */
final readonly class ListAdminTopSettingsAction
{
    /**
     * @param SettingReadService $settingRead 設定読取
     */
    public function __construct(private SettingReadService $settingRead) {}

    /**
     * @return Collection<int, AdminSettingData>
     */
    public function execute(): Collection
    {
        return $this->settingRead->listAdminTop();
    }
}
